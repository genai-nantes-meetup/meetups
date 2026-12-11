import { formatDate, type Lang } from '../../i18n';
import type { CalendarEvent } from './meetup-calendar';

export type LocalTalk = {
  date: string;
  title: string;
  url: string;
  meetupUrl?: string;
  cover?: string;
  venue?: string;
  hasRecording: boolean;
};

export function featuredMeetup(local: LocalTalk[], calendar: CalendarEvent[] | null, now: string, lang: Lang) {
  const today = now.slice(0, 10);
  const remote = calendar?.find(event => event.ends > now);
  const meetupId = (url = '') => /\/events\/(\d+)/.exec(url)?.[1];
  if (remote) {
    const id = meetupId(remote.url);
    const talk = local.find(item => id && meetupId(item.meetupUrl) === id);
    const date = remote.starts.slice(0, 10);
    const hour = remote.starts.slice(11, 16);
    return {
      upcoming: true, date, title: remote.title,
      dateLabel: formatDate(date, lang) + (hour !== '00:00' ? ' · ' + hour : ''),
      url: remote.url,
      cover: talk?.cover || remote.cover || '/meetup-art.webp',
      venue: remote.venue || talk?.venue,
    };
  }

  // Local entries are supplied newest first. An empty live feed is authoritative.
  const next = calendar === null ? local.findLast(talk => talk.date >= today && talk.meetupUrl && !talk.hasRecording) : undefined;
  const last = local.find(talk => {
    if (talk.date !== today) return talk.date < today;
    return talk.hasRecording || calendar?.some(event =>
      event.ends <= now && talk.meetupUrl && meetupId(event.url) === meetupId(talk.meetupUrl));
  });
  const talk = next ?? last;
  if (!talk) return null;
  return {
    upcoming: Boolean(next), date: talk.date, dateLabel: formatDate(talk.date, lang),
    title: talk.title, url: next?.meetupUrl ?? talk.url,
    cover: talk.cover || '/meetup-art.webp', venue: talk.venue,
  };
}
