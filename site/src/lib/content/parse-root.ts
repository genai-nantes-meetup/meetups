import path from 'node:path';
import { decodeHref } from './href';

export type RootEvent = { date: string; title: string; folderHint: string };

/** `- [YYYY-MM-DD - Title](./Folder%20Name/)`; the date shape filters out non-event links. */
const EVENT_LINE = /^\s*[-*]\s+\[(\d{4}-\d{2}-\d{2}) - (.+)\]\(([^)]+)\)\s*$/;
/** Year headings (`### 2026`) open an events section; any other heading closes it. */
const YEAR_HEADING = /^#{1,6}\s+\d{4}\s*$/;
const ANY_HEADING = /^#{1,6}\s+/;

export function parseRootReadme(md: string): RootEvent[] {
  const events: RootEvent[] = [];
  let inEvents = false;
  for (const line of md.split(/\r?\n/)) {
    if (YEAR_HEADING.test(line)) {
      inEvents = true;
      continue;
    }
    if (ANY_HEADING.test(line)) {
      inEvents = false;
      continue;
    }
    if (!inEvents) continue;
    const match = EVENT_LINE.exec(line);
    if (!match) continue;
    const [, date, title, href] = match;
    const folderHint = path.posix.normalize(decodeHref(href!.trim())).replace(/^\.\//, '').replace(/\/+$/, '');
    events.push({ date: date!, title: title!.trim(), folderHint });
  }
  return events;
}
