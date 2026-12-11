import site from '../../data/site.json';

export type CalendarEvent = {
  title: string;
  starts: string;
  ends: string;
  url: string;
  venue?: string;
  cover?: string;
};

// Compare both UTC and TZID=Europe/Paris calendar entries on the same local clock.
const parisClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});
export const parisTime = (date: Date) => parisClock.format(date).replace(' ', 'T');

function calendarTime(value = '') {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(value);
  if (!match) return '';
  const [, year, month, day, hour = '00', minute = '00', second = '00', utc] = match;
  const local = `${year}-${month}-${day}T${hour}:${minute}:${second}`;
  if (!Number.isFinite(Date.parse(local + 'Z'))) return '';
  return utc ? parisTime(new Date(local + 'Z')) : local;
}

export function parseMeetupCalendar(feed: string): CalendarEvent[] {
  const unfolded = feed.replace(/\r?\n[ \t]/g, '').replace(/\r/g, '');
  if (!unfolded.startsWith('BEGIN:VCALENDAR') || !unfolded.includes('END:VCALENDAR')) {
    throw new Error('Invalid Meetup calendar');
  }
  const events: CalendarEvent[] = [];
  for (const [, body] of unfolded.matchAll(/^BEGIN:VEVENT\n([\s\S]*?)^END:VEVENT$/gm)) {
    const fields = new Map<string, string>();
    for (const line of body!.split('\n')) {
      const match = /^([A-Z-]+)(?:;[^:]*)?:(.*)$/.exec(line);
      if (match) fields.set(match[1]!, match[2]!.replace(/\\([\\,;nN])/g, (_, c: string) => /n/i.test(c) ? ' ' : c));
    }
    const starts = calendarTime(fields.get('DTSTART'));
    const title = fields.get('SUMMARY')?.trim();
    const url = fields.get('URL') ?? '';
    if (!starts || !title || fields.get('STATUS') === 'CANCELLED' ||
        !/^https:\/\/www\.meetup\.com\/(?:[a-z]{2}(?:-[A-Z]{2})?\/)?generative-ai-nantes\/events\/\d+\/?$/.test(url)) continue;
    const allDay = fields.get('DTSTART')?.length === 8;
    const ends = calendarTime(fields.get('DTEND')) || (allDay ? starts.slice(0, 10) + 'T23:59:59' : starts);
    events.push({ starts, ends, title, url, venue: fields.get('LOCATION') });
  }
  return events.sort((a, b) => a.starts.localeCompare(b.starts));
}

async function downloadCalendar() {
  const source = site.links.meetup.replace(/\/$/, '') + '/events/ical/';
  const response = await fetch(source, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`Meetup returned ${response.status}`);
  const events = parseMeetupCalendar(await response.text());
  const next = events.find(event => event.ends > parisTime(new Date()));
  // Meetup's calendar has no cover. The public event page supplies the sharing image.
  if (next) {
    try {
      const page = await fetch(next.url, { signal: AbortSignal.timeout(2500) });
      if (page.ok) {
        const image = (await page.text()).match(/<meta\s+property="og:image"\s+content="(https:\/\/[^"]+)"/i)?.[1];
        if (image) next.cover = image.replaceAll('&amp;', '&');
      }
    } catch { /* The calendar entry remains usable without its cover. */ }
  }
  return events;
}

export const refreshMs = 5 * 60_000;
let cached: Promise<CalendarEvent[]> | undefined;
let expires = 0;
export function getMeetupCalendar() {
  if (!cached || Date.now() >= expires) {
    expires = Date.now() + refreshMs;
    cached = downloadCalendar().catch((error: unknown) => {
      cached = undefined;
      throw error;
    });
  }
  return cached;
}

export async function calendarResponse() {
  try {
    return Response.json(await getMeetupCalendar(), { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' } });
  } catch {
    return new Response('Calendar temporarily unavailable', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
