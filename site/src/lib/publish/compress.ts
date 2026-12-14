import { execFile } from 'node:child_process';
import { rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { MAX_FILE_BYTES } from './limits';

const execFileAsync = promisify(execFile);

/** Runs an external command; rejects when it fails. Injected in tests so no real `gs` is needed. */
export type Runner = (cmd: string, args: string[]) => Promise<void>;

export const GS_COMMAND = 'gs';

/** Ghostscript presets from best to worst quality: `/ebook` (150 dpi) first, `/screen` (72 dpi) as last resort. */
export const GS_PRESETS = ['/ebook', '/screen'] as const;

/** Fixed temp file names used while compressing: no user-controlled characters (see `compressPdf`). */
export const GS_INPUT_NAME = 'gs-input.tmp.pdf';
export const GS_OUTPUT_NAME = 'gs-output.tmp.pdf';

export const GS_MISSING_MESSAGE = 'Ghostscript (gs) not found: install it to compress PDFs over 25 MiB';

/** Spawn error codes meaning the executable is absent or unreachable (a sandboxed PATH reports EPERM instead of ENOENT). */
const GS_UNAVAILABLE_CODES = new Set(['ENOENT', 'EACCES', 'EPERM']);

/** Large buffer so gs warnings on stdout/stderr never abort the run. */
const GS_MAX_BUFFER_BYTES = 64 * 1024 * 1024;

export const defaultRunner: Runner = async (cmd, args) => {
  try {
    await execFileAsync(cmd, args, { maxBuffer: GS_MAX_BUFFER_BYTES });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (cmd === GS_COMMAND && code !== undefined && GS_UNAVAILABLE_CODES.has(code)) {
      throw new Error(GS_MISSING_MESSAGE, { cause: err });
    }
    throw err;
  }
};

/**
 * Rewrites `src` into `dest` with Ghostscript, trying each preset until the output fits the
 * Cloudflare per-file limit. Returns the output size. Throws, naming `src`, when none fits.
 */
export async function compressPdf(src: string, dest: string, run: Runner = defaultRunner): Promise<number> {
  // Ghostscript reads `%d` in -sOutputFile as a page-number template, so a user-chosen name such
  // as `90% IA.pdf` must never reach it: write to a fixed name beside `dest`, then rename.
  const output = path.join(path.dirname(dest), GS_OUTPUT_NAME);
  try {
    for (const preset of GS_PRESETS) {
      await run(GS_COMMAND, [
        '-sDEVICE=pdfwrite',
        '-dCompatibilityLevel=1.5',
        `-dPDFSETTINGS=${preset}`,
        '-dNOPAUSE',
        '-dQUIET',
        '-dBATCH',
        `-sOutputFile=${output}`,
        src,
      ]);
      const { size } = await stat(output);
      if (size <= MAX_FILE_BYTES) {
        await rename(output, dest);
        return size;
      }
    }
  } finally {
    // Present only after a failure or an oversized last attempt; a successful rename moved it.
    await rm(output, { force: true });
  }
  throw new Error(
    `Cannot bring ${path.basename(src)} under ${MAX_FILE_BYTES} bytes with presets ${GS_PRESETS.join(', ')}: ${src}`,
  );
}
