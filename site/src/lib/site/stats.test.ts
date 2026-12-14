import { describe, expect, it } from 'vitest';
import type { EventEntry, Slide } from '../content/types';
import { computeStats, latestEvent } from './stats';

function slide(file: string): Slide {
  return { title: file, kind: 'pdf', file, bytes: 1 };
}

function event(slug: string, date: string, slideFiles: string[] = []): EventEntry {
  return {
    slug,
    code: slug.toUpperCase(),
    date,
    year: Number(date.slice(0, 4)),
    title: slug,
    folder: slug,
    speakers: [],
    eventLinks: [],
    resources: [],
    slides: slideFiles.map(slide),
  };
}

describe('computeStats', () => {
  it('returns zeros and no first year for an empty list', () => {
    expect(computeStats([])).toEqual({ eventCount: 0, slideCount: 0, firstYear: null });
  });

  it('counts events that have zero slides', () => {
    const stats = computeStats([event('a', '2025-03-01'), event('b', '2024-03-01')]);
    expect(stats).toEqual({ eventCount: 2, slideCount: 0, firstYear: 2024 });
  });

  it('sums slides across events', () => {
    const stats = computeStats([event('a', '2026-01-10', ['x.pdf', 'y.pdf']), event('b', '2025-01-10', ['z.pdf'])]);
    expect(stats.slideCount).toBe(3);
    expect(stats.eventCount).toBe(2);
  });

  it('finds the first year whatever the input order', () => {
    const stats = computeStats([event('a', '2024-06-01'), event('b', '2023-12-31'), event('c', '2026-01-01')]);
    expect(stats.firstYear).toBe(2023);
  });

  it('handles a single event', () => {
    expect(computeStats([event('a', '2023-01-01', ['x.pdf'])])).toEqual({
      eventCount: 1,
      slideCount: 1,
      firstYear: 2023,
    });
  });
});

describe('latestEvent', () => {
  it('returns null for an empty list', () => {
    expect(latestEvent([])).toBeNull();
  });

  it('picks the newest date whatever the input order', () => {
    const latest = latestEvent([event('old', '2024-01-01'), event('new', '2026-02-01'), event('mid', '2025-05-05')]);
    expect(latest?.slug).toBe('new');
  });

  it('keeps the first of two events on the same date', () => {
    expect(latestEvent([event('a', '2026-02-01'), event('b', '2026-02-01')])?.slug).toBe('a');
  });
});
