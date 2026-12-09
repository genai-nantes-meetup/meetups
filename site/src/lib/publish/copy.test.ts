import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Runner } from './compress';
import { isPublishableEntry, publishSlides, walkFiles } from './copy';
import { MAX_FILE_BYTES } from './limits';

const README = '# GenAI Nantes\n\n### 2024\n\n- [2024-01-10 - First](./S1E01%20-%20First/)\n';
const FOLDER = 'S1E01 - First';
const WEIRD_NAME = "Slides d'été + démo.pdf";
const WEIRD_BYTES = Buffer.from([0, 1, 2, 255, 254, 37, 80, 68, 70]);

let root: string;
let dist: string;
// Every temp dir ever created by makeRepo, removed in afterEach (makeRepo runs again inside some tests).
const created: string[] = [];

async function makeRepo(extra?: (event: string) => Promise<void>) {
  root = await mkdtemp(path.join(tmpdir(), 'repo-'));
  dist = await mkdtemp(path.join(tmpdir(), 'dist-'));
  created.push(root, dist);
  await writeFile(path.join(root, 'README.md'), README);
  const event = path.join(root, FOLDER);
  await mkdir(event);
  await writeFile(path.join(event, 'README.md'), '# First\n');
  await writeFile(path.join(event, WEIRD_NAME), WEIRD_BYTES);
  await mkdir(path.join(event, 'deck', 'assets'), { recursive: true });
  await writeFile(path.join(event, 'deck', 'index.html'), '<html></html>');
  await writeFile(path.join(event, 'deck', 'assets', 'a b.css'), 'body{}');
  await extra?.(event);
}

beforeEach(async () => {
  await makeRepo();
});

afterEach(async () => {
  await Promise.all(created.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('isPublishableEntry', () => {
  it.each([
    ['/deck/.DS_Store', false],
    ['/deck/.env', false],
    ['/deck/.', false],
    ['/deck/node_modules', false],
    ['/deck/NODE_MODULES_not', true],
    ['/deck/my.node_modules', true],
    ['/deck/LICENSE', true],
    ['/deck/licenses', true],
    ['/deck/a.dotted.name.js', true],
  ])('%s -> %s', (p, expected) => {
    expect(isPublishableEntry(p)).toBe(expected);
  });
});

describe('publishSlides', () => {
  it('copies a file with space, apostrophe, accent and + byte-identical', async () => {
    await publishSlides(root, dist);
    const copy = await readFile(path.join(dist, 'slides', 's1e01', WEIRD_NAME));
    expect(copy.equals(WEIRD_BYTES)).toBe(true);
  });

  it('copies a deck folder whole and never copies READMEs', async () => {
    await publishSlides(root, dist);
    const base = path.join(dist, 'slides', 's1e01');
    expect(await readFile(path.join(base, 'deck', 'assets', 'a b.css'), 'utf8')).toBe('body{}');
    expect(await readFile(path.join(base, 'deck', 'index.html'), 'utf8')).toBe('<html></html>');
    expect((await readdir(base)).sort()).toEqual(['deck', WEIRD_NAME].sort());
  });

  it('skips dot-entries and node_modules at any depth but keeps license files', async () => {
    await makeRepo(async (event) => {
      const deck = path.join(event, 'deck');
      await writeFile(path.join(deck, '.DS_Store'), 'x');
      await writeFile(path.join(deck, '.env'), 'SECRET=1');
      await mkdir(path.join(deck, 'node_modules'));
      await writeFile(path.join(deck, 'node_modules', 'x.js'), 'x');
      await mkdir(path.join(deck, 'js', 'node_modules'), { recursive: true });
      await writeFile(path.join(deck, 'js', 'node_modules', 'y.js'), 'y');
      await mkdir(path.join(deck, 'js', '.git'));
      await writeFile(path.join(deck, 'js', '.git', 'HEAD'), 'ref');
      await writeFile(path.join(deck, 'js', 'app.js'), 'app');
      await writeFile(path.join(deck, 'LICENSE'), 'MIT');
      await writeFile(path.join(deck, 'CREDITS'), 'credits');
      await mkdir(path.join(deck, 'licenses'));
      await writeFile(path.join(deck, 'licenses', 'a.txt'), 'a');
    });
    await publishSlides(root, dist);
    const copied = (await walkFiles(path.join(dist, 'slides', 's1e01', 'deck'))).map((f) => f.path).sort();
    expect(copied).toEqual(['CREDITS', 'LICENSE', 'assets/a b.css', 'index.html', 'js/app.js', 'licenses/a.txt']);
  });

  it('leaves the source files unchanged', async () => {
    const src = path.join(root, FOLDER, WEIRD_NAME);
    const before = await stat(src);
    await publishSlides(root, dist);
    expect((await readFile(src)).equals(WEIRD_BYTES)).toBe(true);
    expect((await stat(src)).mtimeMs).toBe(before.mtimeMs);
  });

  it('copies nothing for an event without slides', async () => {
    await makeRepo(async (event) => {
      await rm(path.join(event, 'deck'), { recursive: true });
      await rm(path.join(event, WEIRD_NAME));
    });
    await publishSlides(root, dist);
    expect(await readdir(dist)).toEqual([]);
  });

  it('copes with an empty deck directory (no index.html, not a deck)', async () => {
    await makeRepo(async (event) => {
      await mkdir(path.join(event, 'empty'));
    });
    await publishSlides(root, dist);
    expect(await readdir(path.join(dist, 'slides', 's1e01'))).not.toContain('empty');
  });

  it('compresses an oversized PDF copy, never the source', async () => {
    const big = Buffer.alloc(MAX_FILE_BYTES + 1);
    await makeRepo(async (event) => {
      await writeFile(path.join(event, 'big.pdf'), big);
    });
    const calls: string[][] = [];
    const run: Runner = async (cmd, args) => {
      calls.push([cmd, ...args]);
      const out = args.find((a) => a.startsWith('-sOutputFile='));
      if (out) await writeFile(out.slice('-sOutputFile='.length), 'small');
    };
    await publishSlides(root, dist, run);
    expect(await readFile(path.join(dist, 'slides', 's1e01', 'big.pdf'), 'utf8')).toBe('small');
    expect((await stat(path.join(root, FOLDER, 'big.pdf'))).size).toBe(MAX_FILE_BYTES + 1);
    expect(calls[0]).toEqual(['gs', '--version']);
  });

  it('never hands a % or the user file name to gs, and leaves no temp file', async () => {
    const name = '90% IA (v2).pdf';
    await makeRepo(async (event) => {
      await writeFile(path.join(event, name), Buffer.alloc(MAX_FILE_BYTES + 1));
    });
    const calls: string[][] = [];
    const run: Runner = async (cmd, args) => {
      calls.push([cmd, ...args]);
      const out = args.find((a) => a.startsWith('-sOutputFile='));
      if (out) await writeFile(out.slice('-sOutputFile='.length), 'small');
    };
    await publishSlides(root, dist, run);
    const gsRuns = calls.filter((c) => c[1] !== '--version');
    expect(gsRuns.length).toBeGreaterThan(0);
    for (const call of gsRuns) {
      for (const arg of call) {
        expect(arg).not.toContain('%');
        expect(arg).not.toContain(name);
      }
    }
    const base = path.join(dist, 'slides', 's1e01');
    expect(await readFile(path.join(base, name), 'utf8')).toBe('small');
    expect((await readdir(base)).sort()).toEqual(['deck', name, WEIRD_NAME].sort());
  });

  it('does not call gs when every file fits', async () => {
    const run = vi.fn<Runner>(async () => {});
    await publishSlides(root, dist, run);
    expect(run).not.toHaveBeenCalled();
  });

  it('fails with an actionable message when gs is missing and a PDF is oversized', async () => {
    await makeRepo(async (event) => {
      await writeFile(path.join(event, 'big.pdf'), Buffer.alloc(MAX_FILE_BYTES + 1));
    });
    const run: Runner = async () => {
      throw new Error('Ghostscript (gs) not found: install it to compress PDFs over 25 MiB');
    };
    await expect(publishSlides(root, dist, run)).rejects.toThrow(/Ghostscript \(gs\) not found/);
  });

  it('fails when an oversized non-PDF file cannot be compressed', async () => {
    await makeRepo(async (event) => {
      await writeFile(path.join(event, 'huge.html'), Buffer.alloc(MAX_FILE_BYTES + 1));
    });
    await expect(publishSlides(root, dist)).rejects.toThrow(/huge\.html/);
  });
});
