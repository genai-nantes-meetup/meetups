import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_LANG } from '../../i18n/locales';

const SITE_ROOT = path.resolve(import.meta.dirname, '../../..');
const REDIRECTS_FILE = path.join(SITE_ROOT, 'public', '_redirects');
/** Cloudflare Pages `_redirects` syntax: `<source> <destination> <status>`. */
const ROOT_REDIRECT_LINE = `/ /${DEFAULT_LANG}/ 302`;

describe('public/_redirects', () => {
  it('sends the site root to the default language with a temporary redirect', () => {
    const lines = readFileSync(REDIRECTS_FILE, 'utf8').split('\n').filter((l) => l.trim() !== '');
    expect(lines).toEqual([ROOT_REDIRECT_LINE]);
  });
});

describe('404 page source', () => {
  const page = readFileSync(path.join(SITE_ROOT, 'src', 'pages', '404.astro'), 'utf8');

  it('exists at the top level so the build emits dist/404.html', () => {
    expect(page.length).toBeGreaterThan(0);
  });

  it('is not indexed', () => {
    expect(page).toMatch(/\bnoindex\b/);
  });
});
