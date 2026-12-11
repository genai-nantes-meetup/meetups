import type { APIRoute } from 'astro';
import { absoluteUrl } from '../lib/site/paths';
export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\nSitemap: ${absoluteUrl('/sitemap.xml')}\n`);
