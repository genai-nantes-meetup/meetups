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

/** The most recent event by date, independent of the input order; null for an empty list. */
export function latestEvent(events: EventEntry[]): EventEntry | null {
  let latest: EventEntry | null = null;
  for (const event of events) {
    if (latest === null || event.date > latest.date) latest = event;
  }
  return latest;
}
