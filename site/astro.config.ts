import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import { slidesDevServer } from './src/integrations/slides-dev-server';

// French is the default locale: the community is based in Nantes.
const DEFAULT_LOCALE = 'fr';
const LOCALES = ['fr', 'en'];

export default defineConfig({
  // Static output: Cloudflare Pages serves plain files.
  output: 'static',
  integrations: [react(), slidesDevServer()],
  i18n: {
    defaultLocale: DEFAULT_LOCALE,
    locales: LOCALES,
  },
});
