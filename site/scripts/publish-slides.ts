import path from 'node:path';
import { publishSlides } from '../src/lib/publish/copy';
import { describeError } from '../src/lib/publish/describe-error';

/** Repo root (event folders) relative to `site/`, where `npm run build` runs. */
const REPO_ROOT = path.resolve('..');
/** Astro's static output directory. */
const DIST_DIR = path.resolve('dist');

try {
  await publishSlides(REPO_ROOT, DIST_DIR);
  console.log(`Slides published to ${path.join(DIST_DIR, 'slides')}`);
} catch (err) {
  console.error(`publish-slides failed: ${describeError(err)}`);
  process.exit(1);
}
