/**
 * Public origin and community links. The values live in `src/data/site.json` (validated at load);
 * they are re-exported here so call sites keep one import path. `astro.config.ts` (`site`) and the
 * page helpers share `SITE_URL`: search engines need absolute canonical/hreflang URLs.
 */
export {
  EVENTBRITE_URL,
  LINKEDIN_URL,
  MEETUP_URL,
  REPOSITORY_URL,
  SITE_URL,
} from '../../data';

/** `loadEvents` reads the repo root, one level above `site/`, where `npm run build` runs. */
export const REPO_ROOT = '..';

/** Public call for talks maintained by the organising team. */
export const TALK_PROPOSAL_URL = 'https://tally.so/r/obQBrV';
