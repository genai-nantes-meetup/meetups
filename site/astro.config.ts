import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import { DEFAULT_LANG, LANGS } from './src/i18n/locales';
import { slidesDevServer } from './src/integrations/slides-dev-server';

export default defineConfig({
  // Static output: Cloudflare Pages serves plain files.
  output: 'static',
  integrations: [react(), slidesDevServer()],
  i18n: {
    defaultLocale: DEFAULT_LANG,
    locales: [...LANGS],
  },
  // Static redirect page (meta refresh) from the site root to the default language.
  redirects: { '/': `/${DEFAULT_LANG}/` },
});
