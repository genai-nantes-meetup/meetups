import { useEffect, useRef, useState } from 'react';
import { formatMegabytes, type ViewerLabels, type ViewerSlide } from '../../lib/viewer-labels';

/**
 * Scripts and same-origin are needed for decks to run their own JS and load sibling files; popups let
 * speaker links open. Top-navigation and forms stay blocked.
 *
 * `allow-scripts` together with `allow-same-origin` on same-origin content is NOT a security
 * boundary: the deck can reach this page's origin and remove the sandbox. The risk is accepted
 * because every deck is authored and reviewed in this repository, never uploaded by visitors.
 */
const IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-popups';

type Props = { slide: ViewerSlide; labels: ViewerLabels; lang: string };

/** HTML slide or deck in an iframe. The iframe (up to ~8 MB) only exists after the visitor clicks Open. */
export default function HtmlDeckFrame({ slide, labels, lang }: Props) {
  const [opened, setOpened] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // The Open button disappears on click: move focus into the deck so keyboard users keep their place.
  useEffect(() => {
    if (opened) frameRef.current?.focus();
  }, [opened]);

  return (
    <div className="sv-panel">
      {opened ? (
        <div className="sv-stage">
          <iframe
            ref={frameRef}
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
