import { describe, expect, it } from 'vitest';
import type { EventEntry } from '../content/types';
import { groupByYear } from './group-by-year';
import { absoluteUrl, communityPath, eventPath, homePath } from './paths';
import { isLang } from '../../i18n/locales';

function event(slug: string, year: number): EventEntry {
  return {
    slug,
    code: slug.toUpperCase(),
    date: `${year}-01-15`,
    year,
    title: slug,
    folder: slug,
    speakers: [],
    eventLinks: [],
    resources: [],
    slides: [],
  };
}

describe('groupByYear', () => {
  it('returns no group for no event', () => {
    expect(groupByYear([])).toEqual([]);
  });

  it('keeps the input order of groups and of events', () => {
    const groups = groupByYear([event('c', 2026), event('b', 2026), event('a', 2025)]);
    expect(groups.map((g) => g.year)).toEqual([2026, 2025]);
    expect(groups[0]!.events.map((e) => e.slug)).toEqual(['c', 'b']);
    expect(groups[1]!.events.map((e) => e.slug)).toEqual(['a']);
  });

  it('opens a new group when a year reappears after another one', () => {
    // Input is expected sorted; a non-sorted input must not silently merge groups.
    const groups = groupByYear([event('a', 2026), event('b', 2025), event('c', 2026)]);
    expect(groups.map((g) => g.year)).toEqual([2026, 2025, 2026]);
  });
});

describe('paths', () => {
  it('builds the localized home path with a trailing slash', () => {
    expect(homePath('fr')).toBe('/fr/');
    expect(homePath('en')).toBe('/en/');
  });

  it('builds the localized community path with a trailing slash', () => {
    expect(communityPath('fr')).toBe('/fr/community/');
    expect(communityPath('en')).toBe('/en/community/');
    expect(absoluteUrl(communityPath('en'))).toBe('https://meetups.naomakers.com/en/community/');
  });

  it('builds the localized event path', () => {
    expect(eventPath('en', 's5e04')).toBe('/en/events/s5e04/');
  });
});

describe('absoluteUrl', () => {
  it('prefixes the public origin', () => {
    expect(absoluteUrl('/fr/')).toBe('https://meetups.naomakers.com/fr/');
    expect(absoluteUrl('/en/events/s5e04/')).toBe('https://meetups.naomakers.com/en/events/s5e04/');
  });

  it('keeps the trailing slash and handles the root', () => {
    expect(absoluteUrl('/')).toBe('https://meetups.naomakers.com/');
    expect(absoluteUrl(homePath('en'))).toBe('https://meetups.naomakers.com/en/');
  });

  it('always starts with the site origin', () => {
    expect(absoluteUrl(eventPath('fr', 'x'))).toMatch(/^https:\/\/meetups\.naomakers\.com\//);
  });
});

describe('isLang', () => {
  it('accepts supported languages only', () => {
    expect(isLang('fr')).toBe(true);
    expect(isLang('en')).toBe(true);
    expect(isLang('de')).toBe(false);
    expect(isLang('')).toBe(false);
    expect(isLang(undefined)).toBe(false);
  });
});
