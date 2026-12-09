import { cp, mkdir, readdir, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import { loadEvents } from '../content/load-events';
import type { EventEntry, Slide } from '../content/types';
import { GS_COMMAND, compressPdf, defaultRunner, type Runner } from './compress';
import { MAX_FILE_BYTES, checkLimits, type PublishedFile } from './limits';

export const SLIDES_DIR = 'slides';

/** Slide-relative path to publish: a deck is copied as its whole folder, others as the single file. */
function publishedPath(slide: Slide): string {
  return slide.kind === 'deck' ? path.posix.dirname(slide.file) : slide.file;
}

/** Lists every file below `dir` with its size; paths are relative to `base`, POSIX separators. */
export async function walkFiles(dir: string, base: string = dir): Promise<PublishedFile[]> {
  const out: PublishedFile[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await walkFiles(full, base)));
    } else {
      out.push({ path: path.relative(base, full).split(path.sep).join('/'), bytes: (await stat(full)).size });
    }
  }
  return out;
}

async function copyEvent(event: EventEntry, repoRoot: string, distDir: string, run: Runner): Promise<void> {
  const srcBase = path.join(repoRoot, event.folder);
  const destBase = path.join(distDir, SLIDES_DIR, event.slug);
  for (const slide of event.slides) {
    const rel = publishedPath(slide);
    const src = path.join(srcBase, rel);
    const dest = path.join(destBase, rel);
    await mkdir(path.dirname(dest), { recursive: true });
    // `cp` preserves bytes exactly; only the copy is ever compressed, never the source.
    await cp(src, dest, { recursive: true });
    const isOversizedPdf = slide.kind === 'pdf' && (await stat(dest)).size > MAX_FILE_BYTES;
    if (isOversizedPdf) {
      const original = `${dest}.original`;
      await cp(dest, original);
      try {
        await compressPdf(original, dest, run);
      } finally {
        await unlink(original);
      }
    }
  }
}

/** Copies every event's slides into `<distDir>/slides/<slug>/`, compresses oversized PDFs, enforces deploy limits. */
export async function publishSlides(repoRoot: string, distDir: string, run: Runner = defaultRunner): Promise<void> {
  const events = await loadEvents(repoRoot);

  const needsGs = events.some((e) =>
    e.slides.some((s) => s.kind === 'pdf' && s.bytes > MAX_FILE_BYTES),
  );
  // Fail before copying anything when Ghostscript is required but unavailable.
  if (needsGs) await run(GS_COMMAND, ['--version']);

  for (const event of events) await copyEvent(event, repoRoot, distDir, run);

  const violations = checkLimits(await walkFiles(distDir));
  if (violations.length > 0) {
    throw new Error(`Deploy limits exceeded:\n${violations.map((v) => `- ${v}`).join('\n')}`);
  }
}
