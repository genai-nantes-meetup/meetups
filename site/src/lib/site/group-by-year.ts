import type { EventEntry } from '../content/types';

export type YearGroup = { year: number; events: EventEntry[] };

/** Groups consecutive events of the same year; `loadEvents` already sorts newest first. */
export function groupByYear(events: EventEntry[]): YearGroup[] {
  const groups: YearGroup[] = [];
  for (const event of events) {
    const last = groups[groups.length - 1];
    if (last && last.year === event.year) last.events.push(event);
    else groups.push({ year: event.year, events: [event] });
  }
  return groups;
}
