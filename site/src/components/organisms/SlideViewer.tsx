import { useState } from 'react';
import HtmlDeckFrame from '../molecules/HtmlDeckFrame';
import PdfViewer from '../molecules/PdfViewer';
import type { ViewerLabels, ViewerSlide } from '../../lib/viewer-labels';
import './SlideViewer.css';

type Props = { slides: ViewerSlide[]; labels: ViewerLabels; lang: string };

/**
 * Slide viewer island. The first slide is selected but nothing is fetched until the visitor clicks
 * Open in the panel. The panel is keyed by URL so switching slide drops the previous viewer
 * (and its pdf.js document) completely.
 */
export default function SlideViewer({ slides, labels, lang }: Props) {
  const [selected, setSelected] = useState(0);
  const slide = slides[selected];
  if (!slide) return null;

  return (
    <div className="sv" role="region" aria-label={labels.region}>
      {slides.length > 1 && (
        <ul className="sv-tabs" aria-label={labels.choose}>
          {slides.map((item, index) => (
            <li key={item.url}>
              <button
                type="button"
                className="sv-btn"
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
              >
                {item.title} ({labels.kind[item.kind]})
              </button>
            </li>
          ))}
        </ul>
      )}
      {slide.kind === 'pdf' ? (
        <PdfViewer key={slide.url} slide={slide} labels={labels} lang={lang} />
      ) : (
        <HtmlDeckFrame key={slide.url} slide={slide} labels={labels} lang={lang} />
      )}
    </div>
  );
}
