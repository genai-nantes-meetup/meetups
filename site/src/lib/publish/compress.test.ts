import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GS_MISSING_MESSAGE, GS_PRESETS, compressPdf, defaultRunner, type Runner } from './compress';
import { MAX_FILE_BYTES } from './limits';

let dir: string;
let src: string;
let dest: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'compress-'));
  src = path.join(dir, "Slide d'été.pdf");
  dest = path.join(dir, 'out.pdf');
  await writeFile(src, 'source');
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

/** Fake gs: writes `sizeFor(preset)` bytes to the -sOutputFile target. */
function fakeRunner(sizeFor: (preset: string) => number, calls: string[]): Runner {
  return async (cmd, args) => {
    expect(cmd).toBe('gs');
    const preset = args.find((a) => a.startsWith('-dPDFSETTINGS='))!.split('=')[1]!;
    calls.push(preset);
    const out = args.find((a) => a.startsWith('-sOutputFile='))!.slice('-sOutputFile='.length);
    await writeFile(out, Buffer.alloc(sizeFor(preset)));
  };
}

describe('defaultRunner', () => {
  it('reports a missing gs with an actionable message', async () => {
    const savedPath = process.env.PATH;
    process.env.PATH = dir; // an empty directory: no gs inside
    try {
      await expect(defaultRunner('gs', ['--version'])).rejects.toThrow(GS_MISSING_MESSAGE);
    } finally {
      process.env.PATH = savedPath;
    }
  });
});

describe('compressPdf', () => {
  it('stops at /ebook when it is small enough', async () => {
    const calls: string[] = [];
    const bytes = await compressPdf(src, dest, fakeRunner(() => MAX_FILE_BYTES, calls));
    expect(calls).toEqual(['/ebook']);
    expect(bytes).toBe(MAX_FILE_BYTES);
    expect((await stat(dest)).size).toBe(MAX_FILE_BYTES);
  });

  it('falls back to /screen when /ebook stays too large', async () => {
    const calls: string[] = [];
    const bytes = await compressPdf(
      src,
      dest,
      fakeRunner((p) => (p === '/ebook' ? MAX_FILE_BYTES + 1 : 10), calls),
    );
    expect(calls).toEqual(['/ebook', '/screen']);
    expect(bytes).toBe(10);
  });

  it('throws naming the file when no preset is small enough', async () => {
    const calls: string[] = [];
    await expect(compressPdf(src, dest, fakeRunner(() => MAX_FILE_BYTES + 1, calls))).rejects.toThrow(
      "Slide d'été.pdf",
    );
    expect(calls).toEqual([...GS_PRESETS]);
  });

  it('propagates a runner failure', async () => {
    const run: Runner = async () => {
      throw new Error('gs exploded');
    };
    await expect(compressPdf(src, dest, run)).rejects.toThrow('gs exploded');
  });

  it('never touches the source file', async () => {
    await compressPdf(src, dest, fakeRunner(() => 1, []));
    expect(await readFile(src, 'utf8')).toBe('source');
  });
});
