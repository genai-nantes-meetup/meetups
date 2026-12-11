import type { EventEntry } from '../content/types';

export type SiteStats = {
  eventCount: number;
  /** Total number of slide files across every event. */
  slideCount: number;
  /** Year of the oldest event, or null when there is no event. */
  firstYear: number | null;
};

/** Real figures shown on the home page, derived from the events at build time. */
export function computeStats(events: EventEntry[]): SiteStats {
  let slideCount = 0;
  let firstYear: number | null = null;
  for (const event of events) {
    slideCount += event.slides.length;
    if (firstYear === null || event.year < firstYear) firstYear = event.year;
  }
  return { eventCount: events.length, slideCount, firstYear };
}

/** Average gap between consecutive event dates, rounded to the nearest day. */
export function meanIntervalDays(events: ReadonlyArray<{ date: string }>): number | null {
  if (events.length < 2) return null;
  const dates = events.map(event => Date.parse(event.date));
  const millisecondsPerDay = 86_400_000;
  return Math.round((Math.max(...dates) - Math.min(...dates)) / millisecondsPerDay / (dates.length - 1));
}

/** The most recent event by date, independent of the input order; null for an empty list. */
export function latestEvent(events: EventEntry[]): EventEntry | null {
  let latest: EventEntry | null = null;
  for (const event of events) {
    if (latest === null || event.date > latest.date) latest = event;
  }
  return latest;
}
