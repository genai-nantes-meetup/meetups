import type { Lang } from '../../i18n/locales';

/** Trailing slashes match Astro's static output (`<path>/index.html`). */
export function homePath(lang: Lang): string {
  return `/${lang}/`;
}

export function eventPath(lang: Lang, slug: string): string {
  return `/${lang}/events/${slug}/`;
}
