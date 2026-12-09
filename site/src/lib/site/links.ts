/**
 * Public origin of the site. Lives here, free of Astro imports, so `astro.config.ts` (`site`)
 * and the page helpers share one value; search engines need absolute canonical/hreflang URLs.
 */
export const SITE_URL = 'https://meetups.naomakers.com';

/** Community pages, as listed in the repository root README. */
export const MEETUP_URL = 'https://www.meetup.com/generative-ai-nantes';
export const EVENTBRITE_URL = 'https://www.eventbrite.com/o/generative-ai-nantes-73163402733';
export const LINKEDIN_URL = 'https://www.linkedin.com/company/generative-ai-nantes/';
export const REPOSITORY_URL = 'https://github.com/genai-nantes-meetup/meetups';

/** `loadEvents` reads the repo root, one level above `site/`, where `npm run build` runs. */
export const REPO_ROOT = '..';
