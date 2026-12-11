import type { APIRoute } from 'astro';
import { LANGS } from '../i18n';
import { loadEvents } from '../lib/content/load-events';
import { directory, speakerPath } from '../lib/site/catalog';
import { absoluteUrl, eventPath } from '../lib/site/paths';
import { REPO_ROOT } from '../lib/site/links';

export const GET: APIRoute = async () => {
  const events = await loadEvents(REPO_ROOT);
  const people = directory(events);
  const urls = LANGS.flatMap((lang) => [
    ...['', 'community/', 'events/', 'speakers/', 'sponsors/'].map((path) => `/${lang}/${path}`),
    ...events.map((e) => eventPath(lang, e.slug)),
    ...people.map((p) => speakerPath(lang, p.slug)),
  ]);
  const entries = urls.map((path) => `<url><loc>${absoluteUrl(path)}</loc></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
