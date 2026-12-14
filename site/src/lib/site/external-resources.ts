import { localTarget } from '../content/href';
import type { Link } from '../content/types';

/**
 * Keeps only links that leave the site (`https:`, `http:`, `mailto:`, protocol-relative).
 * Relative targets (`./a.pdf`, `a.pdf`, `../x.pdf`, `#anchor`) are repo files that resolve to a
 * 404 under `/<lang>/events/<slug>/`; the slide files are already listed in the Slides section.
 * `mailto:` is kept: it is a working link, not a repo file, so hiding it would lose information.
 */
export function externalResources(resources: Link[]): Link[] {
  return resources.filter((link) => link.url.trim() !== '' && localTarget(link.url) === null);
}
