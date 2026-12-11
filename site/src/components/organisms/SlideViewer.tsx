import { useEffect, useState } from 'react';
import HtmlDeckFrame from '../molecules/HtmlDeckFrame';
import PdfViewer from '../molecules/PdfViewer';
import { formatMegabytes, type ViewerLabels, type ViewerSlide } from '../../lib/viewer-labels';
import './SlideViewer.css';

type Props = { slides: ViewerSlide[]; labels: ViewerLabels; lang: string };

export default function SlideViewer({ slides, labels, lang }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const active = slides.find((slide) => slide.url === selected);
  return (
    <>
      <ul className="sv-list" aria-label={labels.choose}>
        {slides.map((slide) => {
          const open = selected === slide.url;

          return (
            <li key={slide.url}>
              <div className="sv-row">
                {slide.preview
                  ? <img className="sv-preview" src={slide.preview} loading="lazy" decoding="async" alt="" />
                  : <span className="sv-format" aria-hidden="true">{slide.kind === 'pdf' ? 'PDF' : '〈/〉'}</span>}
                <div className="sv-details">
                  <a className="sv-title" href={slide.url}>{slide.title}</a>
                  <small>{labels.kind[slide.kind]} · {formatMegabytes(slide.bytes, lang)}</small>
                  {hydrated && (
                    <button type="button" className="sv-btn" aria-expanded={open} aria-controls="presentation-reader"
                      aria-label={`${open ? labels.close : labels.open} — ${slide.title}`}
                      onClick={() => setSelected(open ? null : slide.url)}>
                      {open ? labels.close : labels.open}
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div id="presentation-reader" hidden={!active}>
        {active && (active.kind === 'pdf'
          ? <PdfViewer key={active.url} slide={active} labels={labels} />
          : <HtmlDeckFrame key={active.url} slide={active} labels={labels} />)}
      </div>
    </>
  );
}
