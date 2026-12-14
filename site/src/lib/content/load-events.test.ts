import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadEvents } from './load-events';

let root: string;
let warn: ReturnType<typeof vi.spyOn>;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'load-events-'));
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(async () => {
  warn.mockRestore();
  await rm(root, { recursive: true, force: true });
});

async function makeEvent(folder: string, readme?: string): Promise<string> {
  const dir = path.join(root, folder);
  await mkdir(dir, { recursive: true });
  if (readme !== undefined) await writeFile(path.join(dir, 'README.md'), readme);
  return dir;
}

describe('loadEvents', () => {
  it('builds entries sorted by date descending with slides and links', async () => {
    await writeFile(
      path.join(root, 'README.md'),
      [
        '### 2025',
        '- [2025-01-22 - Old one](./S3E05%20-%20Old/)',
        '### 2026',
        '- [2026-12-08 - New one](./S5E04%20-%20New/)',
        '### Suivre les prochains évènements',
        '- [Meetup.com](https://www.meetup.com/x)',
      ].join('\n'),
    );
    const newDir = await makeEvent(
      'S5E04 - New',
      'Speakers:\n- [Ada](https://x.test/ada)\n\nResources:\n- [Slides](./deck.pdf)\n',
    );
    await writeFile(path.join(newDir, 'deck.pdf'), 'abc');
    await makeEvent('S3E05 - Old', 'Event:\n- [Meetup](https://m.test)');

    const events = await loadEvents(root);
    expect(events.map((e) => e.slug)).toEqual(['s5e04', 's3e05']);
    expect(events[0]).toMatchObject({
      code: 'S5E04',
      date: '2026-12-08',
      year: 2026,
      title: 'New one',
      folder: 'S5E04 - New',
      speakers: [{ label: 'Ada', url: 'https://x.test/ada' }],
      slides: [{ title: 'Slides', kind: 'pdf', file: 'deck.pdf', bytes: 3 }],
    });
    expect(events[1]?.slides).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('resolves a missing folderHint by episode code and warns', async () => {
    await writeFile(path.join(root, 'README.md'), '### 2023\n- [2023-10-23 - Crisp](./S2E1%20-%20Crisp/)');
    await makeEvent('S2E01 - Crisp', 'Speaker:\n- [Ada](https://x.test)');
    const events = await loadEvents(root);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ code: 'S2E01', slug: 's2e01', folder: 'S2E01 - Crisp' });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('warns and picks the first folder (sorted) when two folders share an episode code', async () => {
    await writeFile(path.join(root, 'README.md'), '### 2023\n- [2023-10-23 - Crisp](./S2E1%20-%20Gone/)');
    await makeEvent('S2E01 - B', '');
    await makeEvent('S2E01 - A', '');
    const events = await loadEvents(root);
    expect(events[0]?.folder).toBe('S2E01 - A');
    expect(warn).toHaveBeenCalled();
  });

  it('skips with a warning an event whose folder cannot be found', async () => {
    await writeFile(path.join(root, 'README.md'), '### 2023\n- [2023-10-23 - Ghost](./S9E99%20-%20Ghost/)');
    expect(await loadEvents(root)).toEqual([]);
    expect(warn).toHaveBeenCalled();
  });

  it('keeps the event with empty lists when the event README is malformed or missing', async () => {
    await writeFile(
      path.join(root, 'README.md'),
      '### 2024\n- [2024-01-01 - A](./S1E01%20-%20A/)\n- [2024-02-01 - B](./S1E02%20-%20B/)',
    );
    await makeEvent('S1E01 - A', 'Speakers:\n- [Broken(\n\u0000\u0000 ::: [x](');
    await makeEvent('S1E02 - B');
    const events = await loadEvents(root);
    expect(events).toHaveLength(2);
    for (const e of events) {
      expect(e.speakers).toEqual([]);
      expect(e.eventLinks).toEqual([]);
      expect(e.resources).toEqual([]);
    }
    expect(warn).toHaveBeenCalled();
  });

  it('handles an empty root README', async () => {
    await writeFile(path.join(root, 'README.md'), '');
    expect(await loadEvents(root)).toEqual([]);
  });

  it('rejects when the root README is missing', async () => {
    await expect(loadEvents(root)).rejects.toThrow();
  });
});
