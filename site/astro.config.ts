import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import { DEFAULT_LANG } from './src/i18n/locales';
import { slidesDevServer } from './src/integrations/slides-dev-server';
import { SITE_URL } from './src/lib/site/links';

export default defineConfig({
  site: SITE_URL,
  // Static output: Cloudflare Pages serves plain files.
  output: 'static',
  integrations: [react(), slidesDevServer()],
  // Localized pages declare both /fr/ and /en/ explicitly via getStaticPaths.
  // Static redirect page (meta refresh) from the site root to the default language.
  redirects: { '/': `/${DEFAULT_LANG}/` },
});
