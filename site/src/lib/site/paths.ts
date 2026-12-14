import type { Lang } from '../../i18n/locales';
import { SITE_URL } from './links';

/** Turns a site path (`/fr/`) into a fully qualified URL on the public origin. */
export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).href;
}

/** Trailing slashes match Astro's static output (`<path>/index.html`). */
export function homePath(lang: Lang): string {
  return `/${lang}/`;
}

export function communityPath(lang: Lang): string {
  return `/${lang}/community/`;
}

export function eventPath(lang: Lang, slug: string): string {
  return `/${lang}/events/${slug}/`;
}
