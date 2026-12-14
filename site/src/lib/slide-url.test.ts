import { describe, expect, it } from 'vitest';
import type { EventEntry, Slide } from './content/types';
import { slideUrl } from './slide-url';
import { resolveSlideFile } from '../integrations/slides-dev-server';

const EVENT: EventEntry = {
  slug: 's5e02',
  code: 'S5E02',
  date: '2025-01-15',
  year: 2025,
  title: 'Event',
  folder: 'S5E02 - Event',
  speakers: [],
  eventLinks: [],
  resources: [],
  slides: [],
};

function slide(file: string, kind: Slide['kind'] = 'pdf'): Slide {
  return { title: file, kind, file, bytes: 1 };
}

describe('slideUrl', () => {
  it('builds a plain path for a simple file name', () => {
    expect(slideUrl(EVENT, slide('news.pdf'))).toBe('/slides/s5e02/news.pdf');
  });

  it('encodes apostrophes and accents so the name decodes back', () => {
    const file = "Des slides canon avec l'IA générative.pdf";
    const url = slideUrl(EVENT, slide(file));
    expect(url.startsWith('/slides/s5e02/')).toBe(true);
    expect(url).not.toContain(' ');
    expect(decodeURIComponent(url.slice('/slides/s5e02/'.length))).toBe(file);
  });

  it('encodes + and spaces', () => {
    expect(slideUrl(EVENT, slide('a+b c.pdf'))).toBe('/slides/s5e02/a%2Bb%20c.pdf');
  });

  it('keeps / between the segments of a deck path and encodes each one', () => {
    expect(slideUrl(EVENT, slide('le-port-impossible/index.html', 'deck'))).toBe(
      '/slides/s5e02/le-port-impossible/index.html',
    );
    expect(slideUrl(EVENT, slide('mon deck/é.html', 'deck'))).toBe('/slides/s5e02/mon%20deck/%C3%A9.html');
  });

  it('round-trips through the dev server resolver', () => {
    const file = "Des slides canon avec l'IA générative+.pdf";
    const resolved = resolveSlideFile([EVENT], '/repo', slideUrl(EVENT, slide(file)));
    expect(resolved).toBe(`/repo/${EVENT.folder}/${file}`);
  });
});
