import { describe, expect, it } from 'vitest';
import { parseEventReadme } from './parse-event';
import { isSafeUrl } from './safe-url';

describe('isSafeUrl', () => {
  it.each([
    'https://example.com/a',
    'http://example.com',
    'HTTPS://EXAMPLE.COM',
    'mailto:me@example.com',
    'MAILTO:me@example.com',
    '//cdn.example.com/x',
    './slides.pdf',
    '../x.pdf',
    '#anchor',
    'Slides%20v2.pdf',
  ])('allows %s', (url) => {
    expect(isSafeUrl(url)).toBe(true);
  });

  it.each([
    'javascript:alert(1)',
    ' javascript:alert(1)',
    '\tjavascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'java\tscript:alert(1)',
    'java\nscript:alert(1)',
    'java\rscript:alert(1)',
    '\u0001javascript:alert(1)',
    '  \n javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'DATA:text/html;base64,AAAA',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    'ftp://example.com',
    'blob:https://example.com/id',
  ])('refuses %j', (url) => {
    expect(isSafeUrl(url)).toBe(false);
  });

  it('treats a percent-encoded colon as plain text, not a scheme', () => {
    expect(isSafeUrl('javascript%3Aalert(1)')).toBe(true);
  });

  it('allows the empty string (callers drop empty links on their own)', () => {
    expect(isSafeUrl('')).toBe(true);
  });
});

describe('parseEventReadme drops unsafe links', () => {
  const README = [
    'Speakers:',
    '- [Ada](https://linkedin.com/in/ada)',
    '- [Evil](javascript:alert(1))',
    '- [Sneaky]( JaVaScRiPt:alert(1))',
    '- [Tab](java\tscript:alert(1))',
    '',
    'Resources:',
    '- [Mail](mailto:me@example.com)',
    '- [Data](data:text/html,x)',
    '- [Plain](http://example.com)',
    '- [Local](./a.pdf)',
  ].join('\n');

  it('keeps only https, http, mailto and scheme-less links', () => {
    const parsed = parseEventReadme(README);
    expect(parsed.speakers.map((l) => l.label)).toEqual(['Ada']);
    expect(parsed.resources.map((l) => l.label)).toEqual(['Mail', 'Plain', 'Local']);
  });
});
