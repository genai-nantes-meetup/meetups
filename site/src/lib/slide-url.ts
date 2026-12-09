import type { EventEntry, Slide } from './content/types';

/** Matches `SLIDES_DIR` in the publish step and `SLIDES_PREFIX` in the dev middleware. */
const SLIDES_URL_PREFIX = '/slides';

/**
 * Public URL of a slide file, under `/slides/<slug>/`. Each path segment is percent-encoded
 * (apostrophes, accents, `+`, spaces); `/` stays between segments so deck folders keep working.
 */
export function slideUrl(event: EventEntry, slide: Slide): string {
  const encoded = slide.file.split('/').map(encodeURIComponent).join('/');
  return `${SLIDES_URL_PREFIX}/${event.slug}/${encoded}`;
}
