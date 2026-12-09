import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { scanSlides } from './scan-slides';

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'scan-slides-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('scanSlides', () => {
  it('finds pdf, top-level html and decks; ignores README and .gitkeep', async () => {
    await writeFile(path.join(dir, 'news.pdf'), 'abcd');
    await writeFile(path.join(dir, 'talk.html'), 'xyz');
    await writeFile(path.join(dir, 'README.md'), 'readme');
    await writeFile(path.join(dir, '.gitkeep'), '');
    await writeFile(path.join(dir, 'notes.txt'), 'nope');
    await mkdir(path.join(dir, 'deck', 'assets'), { recursive: true });
    await writeFile(path.join(dir, 'deck', 'index.html'), '12345');
    await writeFile(path.join(dir, 'deck', 'assets', 'a.png'), '123');
    await mkdir(path.join(dir, 'not-a-deck'));
    await writeFile(path.join(dir, 'not-a-deck', 'file.html'), 'x');

    const slides = await scanSlides(dir, []);
    expect(slides).toEqual([
      { title: 'deck', kind: 'deck', file: 'deck/index.html', bytes: 8 },
      { title: 'news', kind: 'pdf', file: 'news.pdf', bytes: 4 },
      { title: 'talk', kind: 'html', file: 'talk.html', bytes: 3 },
    ]);
  });

  it('takes the title from a resource whose local target matches the file', async () => {
    await writeFile(path.join(dir, "L'été é+1.pdf"), 'ab');
    await mkdir(path.join(dir, 'le-port'));
    await writeFile(path.join(dir, 'le-port', 'index.html'), 'a');
    const slides = await scanSlides(dir, [
      { label: 'Slides Accents', url: "./L'%C3%A9t%C3%A9%20%C3%A9+1.pdf" },
      { label: 'Slides Port', url: './le-port/' },
      { label: 'Slides Remote', url: 'https://example.test/le-port' },
    ]);
    expect(slides.map((s) => s.title).sort()).toEqual(['Slides Accents', 'Slides Port']);
    expect(slides.find((s) => s.kind === 'pdf')?.file).toBe("L'été é+1.pdf");
  });

  it('returns an empty list for an empty folder and a folder with no slides', async () => {
    expect(await scanSlides(dir, [])).toEqual([]);
    await writeFile(path.join(dir, 'README.md'), 'x');
    expect(await scanSlides(dir, [])).toEqual([]);
  });

  it('gives a zero-byte file bytes 0', async () => {
    await writeFile(path.join(dir, 'empty.pdf'), '');
    expect((await scanSlides(dir, []))[0]?.bytes).toBe(0);
  });

  it('rejects when the folder does not exist', async () => {
    await expect(scanSlides(path.join(dir, 'missing'), [])).rejects.toThrow();
  });
});
