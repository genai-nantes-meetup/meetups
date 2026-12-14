import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { en } from './en';
import { fr } from './fr';
import { DEFAULT_LANG, LANGS, formatDate, slideCount, t, type Dictionary } from './index';

describe('dictionaries', () => {
  it('fr and en have identical key sets', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
  });

  it('has no empty string', () => {
    for (const dict of [fr, en]) {
      for (const [key, value] of Object.entries(dict)) {
        expect(value, key).not.toBe('');
      }
    }
  });

  it('rejects a dictionary missing a key at compile time', () => {
    // @ts-expect-error `site.title` and every other key are missing.
    const incomplete: Dictionary = { 'footer.source': 'x' };
    expect(Object.keys(incomplete)).toHaveLength(1);
  });

  it('rejects an unknown key at compile time', () => {
    // @ts-expect-error `no.such.key` is not a dictionary key.
    const lookup = () => t('fr', 'no.such.key');
    expect(lookup).toBeTypeOf('function');
  });
});

describe('locales', () => {
  it('lists fr first and uses it as default', () => {
    expect(LANGS).toEqual(['fr', 'en']);
    expect(DEFAULT_LANG).toBe('fr');
  });
});

describe('t', () => {
  it('returns the translation of the requested language', () => {
    expect(t('fr', 'nav.events')).toBe(fr['nav.events']);
    expect(t('en', 'nav.events')).toBe(en['nav.events']);
    expect(t('fr', 'nav.events')).not.toBe(t('en', 'nav.events'));
  });
});

describe('formatDate', () => {
  // West of UTC, local midnight of an ISO date falls on the previous day when read in the
  // machine zone. Pinning it makes the UTC guard testable on any developer machine or CI.
  const WEST_OF_UTC_ZONE = 'America/Los_Angeles';
  let originalTimeZone: string | undefined;

  beforeAll(() => {
    originalTimeZone = process.env.TZ;
    process.env.TZ = WEST_OF_UTC_ZONE;
  });

  afterAll(() => {
    if (originalTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimeZone;
  });

  it('runs in a zone west of UTC (test setup sanity check)', () => {
    // Local day of 2026-12-08T00:00Z is the 7th there; if this fails, TZ was not applied.
    expect(new Date('2026-12-08T00:00:00Z').getDate()).toBe(7);
  });

  it('keeps the calendar day under a zone west of UTC', () => {
    expect(formatDate('2026-12-08', 'fr')).toBe('8 décembre 2026');
    expect(formatDate('2026-12-08', 'en')).toBe('December 8, 2026');
  });

  it('formats in French', () => {
    expect(formatDate('2026-12-08', 'fr')).toBe('8 décembre 2026');
  });

  it('formats in English', () => {
    expect(formatDate('2026-12-08', 'en')).toBe('December 8, 2026');
  });

  it('never shifts the day, even on year boundaries', () => {
    expect(formatDate('2025-01-01', 'en')).toBe('January 1, 2025');
    expect(formatDate('2024-12-31', 'fr')).toBe('31 décembre 2024');
  });

  it('throws on an invalid date instead of printing garbage', () => {
    expect(() => formatDate('not-a-date', 'fr')).toThrow(RangeError);
    expect(() => formatDate('', 'en')).toThrow(RangeError);
  });
});

describe('slideCount', () => {
  it('uses the singular for 1 in both languages', () => {
    expect(slideCount('fr', 1)).toBe('1 slide');
    expect(slideCount('en', 1)).toBe('1 slide');
  });

  it('uses the plural for 2 in both languages', () => {
    expect(slideCount('fr', 2)).toBe('2 slides');
    expect(slideCount('en', 2)).toBe('2 slides');
  });

  it('follows each language plural rule for 0', () => {
    // French treats 0 as singular, English as plural.
    expect(slideCount('fr', 0)).toBe('0 slide');
    expect(slideCount('en', 0)).toBe('0 slides');
  });
});
