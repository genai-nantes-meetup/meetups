import { describe, expect, it } from 'vitest';
import { featuredMeetup, type LocalTalk } from './featured-meetup';
import { parseMeetupCalendar, parisTime } from './meetup-calendar';

const url = 'https://www.meetup.com/generative-ai-nantes/events/317670142/';
const entry = [
  'BEGIN:VEVENT', 'DTSTART;TZID=Europe/Paris:20261208T190000',
  'DTEND:20261208T210000Z', 'SUMMARY:Trois talks', 'URL;VALUE=URI:' + url.slice(0, -1), ' /',
  'LOCATION:Lucca\\, Nantes', 'END:VEVENT',
].join('\r\n');
const feed = (...entries: string[]) => ['BEGIN:VCALENDAR', ...entries, 'END:VCALENDAR'].join('\r\n');
const remote = parseMeetupCalendar(feed(entry));
const talk: LocalTalk = {
  date: '2026-12-08', title: 'Scène ouverte', url: '/fr/events/s5e04/', meetupUrl: url,
  cover: '/covers/s5e04.webp', hasRecording: true,
};
describe('automatic homepage announcement', () => {
  it('unfolds Meetup fields, ignores cancellations and distinguishes an empty feed from an invalid response', () => {
    expect(remote[0]).toMatchObject({ starts: '2026-12-08T19:00:00', ends: '2026-12-08T22:00:00', venue: 'Lucca, Nantes', url });
    expect(parseMeetupCalendar(feed(entry.replace('SUMMARY:', 'STATUS:CANCELLED\r\nSUMMARY:')))).toEqual([]);
    expect(parseMeetupCalendar(feed())).toEqual([]);
    expect(() => parseMeetupCalendar('<html/>')).toThrow();
  });
  it('shows the nearest unpublished event and switches to its successor at the end time', () => {
    const next = entry.replaceAll('20261208', '20261209').replace('Trois talks', 'Autre talk');
    const events = parseMeetupCalendar(feed(next, entry));
    expect(featuredMeetup([], events, '2026-12-08T20:00:00', 'fr')).toMatchObject({ title: 'Trois talks', url });
    expect(featuredMeetup([], events, '2026-12-08T22:00:00', 'fr')?.title).toBe('Autre talk');
  });
  it('honours remote dates and links to Meetup when an event is rescheduled', () => {
    expect(featuredMeetup([{ ...talk, date: '2026-12-07' }], remote, '2026-12-08T18:00:00', 'fr'))
      .toMatchObject({ date: '2026-12-08', upcoming: true, cover: talk.cover, url });
  });
  it('shows the archived event title, cover and page after the meetup', () => {
    for (const calendar of [remote, [], null]) {
      expect(featuredMeetup([talk], calendar, '2026-12-09T01:00:00', 'fr'))
        .toMatchObject({ upcoming: false, title: talk.title, cover: talk.cover, url: talk.url });
    }
    expect(featuredMeetup([talk], remote, '2026-12-08T22:00:00', 'fr')?.upcoming).toBe(false);
    expect(featuredMeetup([{ ...talk, hasRecording: false }], [], '2026-12-09T01:00:00', 'fr')?.url).toBe(talk.url);
  });
  it('links to the event on Meetup when the live calendar is unavailable', () => {
    expect(featuredMeetup([{ ...talk, hasRecording: false }], null, '2026-12-07T12:00:00', 'fr'))
      .toMatchObject({ upcoming: true, title: talk.title, cover: talk.cover, url });
  });
  it('uses the Paris clock in summer too', () => {
    expect(parisTime(new Date('2027-07-08T22:30:00Z'))).toBe('2027-07-09T00:30:00');
  });
});
