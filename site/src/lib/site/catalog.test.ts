import { describe, expect, it } from 'vitest';
import type { EventEntry } from '../content/types';
import { directory, parisDate, recordings, schedule, speakerPath, youtubeId } from './catalog';

const episode: EventEntry = {
  slug: 's1e01',
  code: 'S1E01',
  date: '2026-12-09',
  year: 2026,
  title: 'Meetup',
  folder: 'S1E01 - Meetup',
  speakers: [],
  slides: [],
  resources: [],
  eventLinks: [],
};
describe('meetup catalogue', () => {
  it('switches days at Paris midnight and picks the nearest announced date', () => {
    const day = parisDate(new Date('2026-12-08T23:15:00Z'));
    const later = { ...episode, date: '2027-01-21' };
    const previous = { ...episode, date: '2026-12-08' };
    expect(schedule([later, previous, episode], day)).toEqual({
      upcoming: [episode, later],
      past: [previous],
    });
  });
  it('keeps only person profiles, deduplicating appearances and spelling variants', () => {
    const speaker = { label: 'Remi Wetteren', url: 'https://www.linkedin.com/in/wetterenremi/' };
    const film = {
      ...episode,
      speakers: [
        speaker,
        { ...speaker, label: 'Rémi Wetteren' },
        { label: 'Company', url: 'https://example.com/' },
      ],
    };
    expect(directory([film])).toEqual([
      { slug: 'wetterenremi', name: 'Rémi Wetteren', url: speaker.url, events: [film] },
    ]);
    expect(speakerPath('fr', 'kévin')).toBe('/fr/speakers/k%C3%A9vin/');
  });
  it('recognises real video IDs for a multi-track event and rejects unrelated embed URLs', () => {
    expect(youtubeId('https://youtube.com.example.org/watch?v=X2o43O-AsfQ')).toBeNull();
    expect(youtubeId('https://youtu.be/')).toBeNull();
    const resources = [
      { label: 'Talk A', url: 'https://www.youtube.com/watch?v=X2o43O-AsfQ' },
      { label: 'Talk B', url: 'https://youtu.be/grGRlP2GYqQ?t=3' },
      { label: 'Slides', url: './slides.pdf' },
    ];
    expect(recordings({ ...episode, resources }).map((x) => x.id)).toEqual([
      'X2o43O-AsfQ',
      'grGRlP2GYqQ',
    ]);
  });
});
