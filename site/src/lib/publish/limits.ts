const BYTES_PER_MIB = 1024 * 1024;

/** Cloudflare Pages rejects any single asset larger than 25 MiB. */
export const MAX_FILE_BYTES = 25 * BYTES_PER_MIB;

/** Cloudflare Pages accepts at most 20 000 files per deployment (free plan). */
export const MAX_FILE_COUNT = 20_000;

export type PublishedFile = { path: string; bytes: number };

/** Returns one message per violated Cloudflare Pages limit; empty when the output is deployable. */
export function checkLimits(files: PublishedFile[]): string[] {
  const violations: string[] = [];
  for (const file of files) {
    if (file.bytes > MAX_FILE_BYTES) {
      violations.push(`${file.path} is ${file.bytes} bytes, over the ${MAX_FILE_BYTES} bytes per-file limit`);
    }
  }
  if (files.length > MAX_FILE_COUNT) {
    violations.push(`${files.length} files, over the ${MAX_FILE_COUNT} files limit`);
  }
  return violations;
}
