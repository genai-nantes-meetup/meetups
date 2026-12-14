import { describe, expect, it } from 'vitest';
import { parseEventReadme } from './parse-event';

describe('parseEventReadme', () => {
  it('parses Speaker: and Speakers: sections', () => {
    const one = parseEventReadme('Speaker:\n- [Ada](https://x.test/ada)');
    const many = parseEventReadme('Speakers:\n- [Ada](https://x.test/ada)\n- [Bob](https://x.test/bob)');
    expect(one.speakers).toEqual([{ label: 'Ada', url: 'https://x.test/ada' }]);
    expect(many.speakers.map((s) => s.label)).toEqual(['Ada', 'Bob']);
  });

  it('parses Event and Resources sections and drops empty links', () => {
    const md = [
      'Event:',
      '- [Meetup](https://meetup.test/1)',
      '',
      'Resources:',
      '- [Replay X]()',
      '- [Replay Y](https://youtu.be/y)',
    ].join('\n');
    const parsed = parseEventReadme(md);
    expect(parsed.eventLinks).toEqual([{ label: 'Meetup', url: 'https://meetup.test/1' }]);
    expect(parsed.resources).toEqual([{ label: 'Replay Y', url: 'https://youtu.be/y' }]);
  });

  it('splits a line holding two links into two resources', () => {
    const md = 'Resources:\n- Slides Second Brain: [pdf](./a.pdf) - [html](./a.html)';
    expect(parseEventReadme(md).resources).toEqual([
      { label: 'Slides Second Brain (pdf)', url: './a.pdf' },
      { label: 'Slides Second Brain (html)', url: './a.html' },
    ]);
  });

  it('returns empty arrays when sections are missing', () => {
    expect(parseEventReadme('# Title\n\nSome text')).toEqual({
      speakers: [],
      eventLinks: [],
      resources: [],
    });
    expect(parseEventReadme('')).toEqual({ speakers: [], eventLinks: [], resources: [] });
  });

  it('stops a section at the first non-bullet text line', () => {
    const md = 'Resources:\n- [A](./a.pdf)\n\nMerci à tous !\n- [B](./b.pdf)';
    expect(parseEventReadme(md).resources.map((r) => r.label)).toEqual(['A']);
  });

  it('ignores bullets without a link and unclosed link syntax', () => {
    const md = 'Speakers:\n- Just a name\n- [Broken](\n- [Ok](https://x.test)';
    expect(parseEventReadme(md).speakers).toEqual([{ label: 'Ok', url: 'https://x.test' }]);
  });
});
