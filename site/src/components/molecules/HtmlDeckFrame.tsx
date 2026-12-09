import { useState } from 'react';
import { formatMegabytes, type ViewerLabels, type ViewerSlide } from '../../lib/viewer-labels';

/**
 * Scripts and same-origin are needed for decks to run their own JS and load sibling files; popups let
 * speaker links open. Top-navigation and forms stay blocked.
 */
const IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-popups';

type Props = { slide: ViewerSlide; labels: ViewerLabels; lang: string };

/** HTML slide or deck in an iframe. The iframe (up to ~8 MB) only exists after the visitor clicks Open. */
export default function HtmlDeckFrame({ slide, labels, lang }: Props) {
  const [opened, setOpened] = useState(false);

  return (
    <div className="sv-panel">
      {opened ? (
        <div className="sv-stage">
          <iframe
            className="sv-frame"
            src={slide.url}
            title={slide.title}
            sandbox={IFRAME_SANDBOX}
            loading="lazy"
          />
        </div>
      ) : (
        <div className="sv-stage sv-poster">
          <button type="button" className="sv-btn sv-btn--primary" onClick={() => setOpened(true)}>
            {labels.open}
          </button>
          <span className="sv-hint">{formatMegabytes(slide.bytes, lang)}</span>
        </div>
      )}
      <div className="sv-actions">
        <a className="sv-link" href={slide.url} target="_blank" rel="noopener">
          {labels.openInNewTab}
        </a>
      </div>
    </div>
  );
}
