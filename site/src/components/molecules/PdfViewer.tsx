import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
// Vite emits the worker as its own hashed asset and returns its URL: no CDN, and it is never
// inlined in a page bundle. `?url` only resolves a string, so importing it costs nothing at load.
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { arrowKeyAction, INITIAL_VIEWER_STATE, viewerReducer } from '../../lib/viewer-state';
import {
  formatMegabytes,
  formatPageLabel,
  type ViewerLabels,
  type ViewerSlide,
} from '../../lib/viewer-labels';

/**
 * Cap on the canvas pixel ratio. A 3x phone screen would render 9 device pixels per CSS pixel for no
 * visible gain on slides, and a big canvas costs memory and render time.
 */
const MAX_PIXEL_RATIO = 2;

/** Name pdf.js gives to the error thrown by a cancelled render task. */
const RENDER_CANCELLED_ERROR = 'RenderingCancelledException';

/*
 * Slides go up to ~49 MB. `disableAutoFetch: true` stops pdf.js from downloading the rest of the file
 * in the background, so only the bytes needed for the visible page are requested (HTTP range
 * requests, which Cloudflare Pages supports). `disableStream: false` keeps streaming on, which is
 * what lets page 1 show before the whole file arrives.
 */
const PDF_LOAD_OPTIONS = { disableAutoFetch: true, disableStream: false } as const;

type Props = { slide: ViewerSlide; labels: ViewerLabels; lang: string };

type PdfJs = typeof import('pdfjs-dist');

function isRenderCancelled(error: unknown): boolean {
  return error instanceof Error && error.name === RENDER_CANCELLED_ERROR;
}

/** PDF slide viewer. Nothing is fetched until the visitor clicks Open; pdf.js itself loads lazily too. */
export default function PdfViewer({ slide, labels, lang }: Props) {
  const [state, dispatch] = useReducer(viewerReducer, INITIAL_VIEWER_STATE);
  // Incremented on each click on Open (including retries) to (re)start the load effect.
  const [attempt, setAttempt] = useState(0);
  const [stageWidth, setStageWidth] = useState(0);
  const docRef = useRef<PDFDocumentProxy | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const retryRef = useRef<HTMLButtonElement | null>(null);
  // Settles when the last render attempt is over: a canvas cannot take a new render() before that.
  const lastRenderSettled = useRef<Promise<void>>(Promise.resolve());

  const open = useCallback(() => {
    dispatch({ type: 'open' });
    setAttempt((count) => count + 1);
  }, []);

  // Load the document, only once the visitor asked for it.
  useEffect(() => {
    if (attempt === 0) return;
    let cancelled = false;
    let destroy: (() => Promise<void>) | null = null;

    const load = async () => {
      const pdfjs: PdfJs = await import('pdfjs-dist');
      // The visitor may have switched slide while the library was loading: do not start a download.
      if (cancelled) return;
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
      const task = pdfjs.getDocument({ url: slide.url, ...PDF_LOAD_OPTIONS });
      destroy = () => task.destroy();
      const doc = await task.promise;
      if (cancelled) return;
      docRef.current = doc;
      dispatch({ type: 'loaded', pageCount: doc.numPages });
    };

    load().catch((error: unknown) => {
      if (cancelled) return;
      console.warn(`PDF viewer: cannot load ${slide.url}`, error);
      dispatch({ type: 'failed' });
    });

    return () => {
      cancelled = true;
      docRef.current = null;
      destroy?.().catch((error: unknown) => console.warn('PDF viewer: destroy failed', error));
    };
  }, [attempt, slide.url]);

  const isReady = state.status === 'ready';

  // Track the stage width so the canvas follows the container.
  useEffect(() => {
    const stage = stageRef.current;
    if (!isReady || !stage) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setStageWidth(Math.floor(entry.contentRect.width));
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [isReady]);

  // Keyboard users who just opened the viewer land on the stage, ready for the arrow keys.
  useEffect(() => {
    if (isReady) stageRef.current?.focus();
  }, [isReady]);

  // The Open button unmounts while loading, which drops focus: when it comes back as the retry
  // control after a failure, put focus on it again.
  useEffect(() => {
    if (state.status === 'error') retryRef.current?.focus();
  }, [state.status]);

  // Render the current page, cancelling any render still in flight.
  useEffect(() => {
    const doc = docRef.current;
    const canvas = canvasRef.current;
    if (!isReady || !doc || !canvas || stageWidth <= 0) return;
    let cancelled = false;
    let renderTask: RenderTask | null = null;
    const previous = lastRenderSettled.current;

    const draw = async () => {
      await previous;
      if (cancelled) return;
      const page = await doc.getPage(state.page);
      if (cancelled) return;
      const cssScale = stageWidth / page.getViewport({ scale: 1 }).width;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      const viewport = page.getViewport({ scale: cssScale * pixelRatio });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${stageWidth}px`;
      canvas.style.height = `${Math.floor(viewport.height / pixelRatio)}px`;
      renderTask = page.render({ canvas, viewport });
      await renderTask.promise;
    };

    lastRenderSettled.current = draw().catch((error: unknown) => {
      if (cancelled || isRenderCancelled(error)) return;
      console.warn(`PDF viewer: cannot render page ${state.page} of ${slide.url}`, error);
      dispatch({ type: 'failed' });
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [isReady, state.page, stageWidth, slide.url]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const action = arrowKeyAction(event.key, event, state);
    if (!action) return; // not a page change: leave the key to the browser
    event.preventDefault();
    dispatch({ type: action });
  };

  const pageText = formatPageLabel(labels.pageLabel, state.page, state.pageCount);
  const atFirst = state.page <= 1;
  const atLast = state.page >= state.pageCount;

  return (
    <div className="sv-panel" onKeyDown={onKeyDown}>
      {!isReady && (
        <div className="sv-stage sv-poster">
          {(state.status === 'idle' || state.status === 'error') && (
            <button ref={retryRef} type="button" className="sv-btn sv-btn--primary" onClick={open}>
              {labels.open}
            </button>
          )}
          {state.status === 'idle' && <span className="sv-hint">{formatMegabytes(slide.bytes, lang)}</span>}
          <p className={state.status === 'error' ? 'sv-status sv-error' : 'sv-status'} aria-live="polite">
            {state.status === 'loading' && labels.loading}
            {state.status === 'error' && labels.error}
          </p>
        </div>
      )}

      <div className="sv-actions">
        <a className="sv-link" href={slide.url} download>
          {labels.download}
        </a>
      </div>

      {isReady && (
        <>
          <div ref={stageRef} className="sv-stage" role="group" tabIndex={0} aria-label={labels.region}>
            <canvas ref={canvasRef} className="sv-canvas" role="img" aria-label={pageText} />
          </div>
          <div className="sv-toolbar">
            <button
              type="button"
              className="sv-btn"
              onClick={() => dispatch({ type: 'prev' })}
              disabled={atFirst}
            >
              {labels.prev}
            </button>
            <span className="sv-counter" aria-live="polite">
              {state.page} / {state.pageCount}
            </span>
            <button
              type="button"
              className="sv-btn"
              onClick={() => dispatch({ type: 'next' })}
              disabled={atLast}
            >
              {labels.next}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
