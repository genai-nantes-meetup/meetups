import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import type { AstroIntegration } from 'astro';
import { loadEvents } from '../lib/content/load-events';

const SLIDES_PREFIX = '/slides/';

/** `site/` is the working directory of `astro dev`; the repo root holding the event folders is its parent. */
const REPO_ROOT = path.resolve('..');

/** File served for a directory request. */
const DIRECTORY_INDEX = 'index.html';

const HTTP_NOT_FOUND = 404;
const HTTP_SERVER_ERROR = 500;

const CONTENT_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
};
// Dev only: `Range` requests are not supported (the whole file is streamed). Decks seek fine from
// the full response; production on Cloudflare Pages supports ranges natively.
const DEFAULT_CONTENT_TYPE = 'application/octet-stream';

type SlugFolder = { slug: string; folder: string };

/**
 * Maps `/slides/<slug>/<file...>` to an absolute path in the repo, or null when the URL is not a
 * slide URL, names an unknown slug, is malformed, or tries to escape the event folder.
 */
export function resolveSlideFile(events: SlugFolder[], repoRoot: string, url: string): string | null {
  if (!url.startsWith(SLIDES_PREFIX)) return null;
  const pathname = url.slice(SLIDES_PREFIX.length).split(/[?#]/)[0]!;
  const slash = pathname.indexOf('/');
  if (slash === -1) return null;
  const slug = pathname.slice(0, slash);
  let rest: string;
  try {
    rest = decodeURIComponent(pathname.slice(slash + 1));
  } catch {
    return null;
  }
  if (rest === '') return null;
  const event = events.find((e) => e.slug === slug);
  if (!event) return null;
  const eventDir = path.join(repoRoot, event.folder);
  // A directory URL (`deck/`) serves its `index.html`, as Cloudflare Pages does in production.
  const full = path.join(eventDir, rest.endsWith('/') ? `${rest}${DIRECTORY_INDEX}` : rest);
  return full.startsWith(eventDir + path.sep) ? full : null;
}

/** Serves slides straight from the event folders in dev: no copy, no compression. */
export function slidesDevServer(): AstroIntegration {
  return {
    name: 'slides-dev-server',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          if (!req.url?.startsWith(SLIDES_PREFIX)) return next();
          try {
            // Re-scan on every request so a slide added during dev shows up without a restart.
            const events = await loadEvents(REPO_ROOT);
            const file = resolveSlideFile(events, REPO_ROOT, req.url);
            const isFile = file !== null && (await stat(file).then((s) => s.isFile(), () => false));
            if (!file || !isFile) {
              res.statusCode = HTTP_NOT_FOUND;
              res.end('Not found');
              return;
            }
            res.setHeader('Content-Type', CONTENT_TYPES[path.extname(file).toLowerCase()] ?? DEFAULT_CONTENT_TYPE);
            createReadStream(file).pipe(res);
          } catch (err) {
            console.error('slides-dev-server:', err);
            res.statusCode = HTTP_SERVER_ERROR;
            res.end('Internal error');
          }
        });
      },
    },
  };
}
