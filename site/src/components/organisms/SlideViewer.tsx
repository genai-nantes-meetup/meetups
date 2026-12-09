import { useEffect, useState } from 'react';
import HtmlDeckFrame from '../molecules/HtmlDeckFrame';
import PdfViewer from '../molecules/PdfViewer';
import { formatMegabytes, type ViewerLabels, type ViewerSlide } from '../../lib/viewer-labels';
import './SlideViewer.css';

type Props = { slides: ViewerSlide[]; labels: ViewerLabels; lang: string };

/**
 * Slide viewer island with ONE slide chooser. Before hydration (and without JS) each entry is a
 * real link to the slide file, so every slide can still be opened or downloaded. Once hydrated the
 * entries become toggle buttons that select the slide shown in the panel. Nothing is fetched until
 * the visitor clicks Open in the panel. The panel is keyed by URL so switching slide drops the
 * previous viewer (and its pdf.js document) completely.
 */
export default function SlideViewer({ slides, labels, lang }: Props) {
  const [selected, setSelected] = useState(0);
  // False on the server and on the first client render, so the markup matches before hydration.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  const slide = slides[selected];
  if (!slide) return null;

  return (
    <div className="sv" role="region" aria-label={labels.region}>
      <ul className="sv-tabs" aria-label={labels.choose}>
        {slides.map((item, index) => {
          const content = (
            <>
              <span className="sv-tab-title">{item.title}</span>
              <span className="sv-kind">{labels.kind[item.kind]}</span>
              <span className="sv-size">{formatMegabytes(item.bytes, lang)}</span>
            </>
          );
          return (
            <li key={item.url}>
              {hydrated ? (
                <button
                  type="button"
                  className="sv-tab"
                  aria-pressed={index === selected}
                  onClick={() => setSelected(index)}
                >
                  {content}
                </button>
              ) : (
                <a className="sv-tab" href={item.url}>
                  {content}
                </a>
              )}
            </li>
          );
        })}
      </ul>
      {slide.kind === 'pdf' ? (
        <PdfViewer key={slide.url} slide={slide} labels={labels} lang={lang} />
      ) : (
        <HtmlDeckFrame key={slide.url} slide={slide} labels={labels} lang={lang} />
      )}
    </div>
  );
}
