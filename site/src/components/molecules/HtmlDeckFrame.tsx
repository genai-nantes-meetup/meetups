import type { ViewerLabels, ViewerSlide } from '../../lib/viewer-labels';

/**
 * Scripts and same-origin are needed for decks to run their own JS and load sibling files; popups let
 * speaker links open. Top-navigation and forms stay blocked.
 *
 * `allow-scripts` together with `allow-same-origin` on same-origin content is NOT a security
 * boundary: the deck can reach this page's origin and remove the sandbox. The risk is accepted
 * because every deck is authored and reviewed in this repository, never uploaded by visitors.
 */
const IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-popups';

type Props = { slide: ViewerSlide; labels: ViewerLabels };

export default function HtmlDeckFrame({ slide, labels }: Props) {
  return (
    <div className="sv-panel">
      <div className="sv-stage">
        <iframe className="sv-frame" src={slide.url} title={slide.title} sandbox={IFRAME_SANDBOX} />
      </div>
      <a className="sv-link" href={slide.url} target="_blank" rel="noopener">{labels.openInNewTab}</a>
    </div>
  );
}
