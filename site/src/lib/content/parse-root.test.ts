import { describe, expect, it } from 'vitest';
import { parseRootReadme } from './parse-root';

describe('parseRootReadme', () => {
  it('parses an event line and decodes the folder hint', () => {
    const md = [
      '### 2026',
      '',
      '- [2026-12-08 - Open mic - lighting talks de la communauté](./S5E04%20-%20Open%20mic/)',
    ].join('\n');
    expect(parseRootReadme(md)).toEqual([
      {
        date: '2026-12-08',
        title: 'Open mic - lighting talks de la communauté',
        folderHint: 'S5E04 - Open mic',
      },
    ]);
  });

  it('ignores links under the follow-up section', () => {
    const md = [
      '### 2025',
      '- [2025-12-10 - Guest Suite - IA & Nocode](./S4E04%20-%20Guest%20Suite/)',
      '',
      '### Suivre les prochains évènements',
      '- [Meetup.com](https://www.meetup.com/generative-ai-nantes)',
      '- [2025-01-01 - Not an event](./Fake/)',
    ].join('\n');
    const events = parseRootReadme(md);
    expect(events).toHaveLength(1);
    expect(events[0]?.folderHint).toBe('S4E04 - Guest Suite');
  });

  it('returns an empty list for empty input', () => {
    expect(parseRootReadme('')).toEqual([]);
  });

  it('skips event-looking lines without a valid date', () => {
    const md = '### 2026\n- [2026-13 - Bad](./X/)\n- [Not dated](./Y/)';
    expect(parseRootReadme(md)).toEqual([]);
  });

  it('keeps a literal plus sign, apostrophe and accents in the folder hint', () => {
    const md =
      "### 2024\n- [2024-07-11 - Workshop](./S2E12%20-%20Streamlit%20+%20Langchain/)\n- [2024-06-19 - AWS - d'apps](./S2E11%20-%20L'été%20é/)";
    const [first, second] = parseRootReadme(md);
    expect(first?.folderHint).toBe('S2E12 - Streamlit + Langchain');
    expect(second?.folderHint).toBe("S2E11 - L'été é");
  });

  it('keeps the raw hint when percent-decoding fails', () => {
    const md = '### 2024\n- [2024-01-01 - Broken](./S1E01%ZZ/)';
    expect(parseRootReadme(md)[0]?.folderHint).toBe('S1E01%ZZ');
  });
});
