import { describe, expect, it } from 'vitest';
import type { Link } from '../content/types';
import { externalResources } from './external-resources';

function link(url: string): Link {
  return { label: url, url };
}

describe('externalResources', () => {
  it.each([
    './a.pdf',
    'a.pdf',
    '../x.pdf',
    './Le%20second%20brain.pdf',
    '#section',
  ])('drops the local target %s', (url) => {
    expect(externalResources([link(url)])).toEqual([]);
  });

  it.each(['https://x.test/a.pdf', 'http://x.test/a.pdf', 'mailto:a@x.test', '//x.test/a'])(
    'keeps the external target %s',
    (url) => {
      expect(externalResources([link(url)])).toEqual([link(url)]);
    },
  );

  it('returns an empty array for an empty list', () => {
    expect(externalResources([])).toEqual([]);
  });

  it('drops an empty url', () => {
    expect(externalResources([link('')])).toEqual([]);
  });

  it('keeps order and only the external links of a mixed list', () => {
    const mixed = [link('./a.pdf'), link('https://x.test/1'), link('b.pdf'), link('https://x.test/2')];
    expect(externalResources(mixed)).toEqual([link('https://x.test/1'), link('https://x.test/2')]);
  });
});
