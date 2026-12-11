import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { EventEntry, Link } from '../content/types';
import { decodeHref } from '../content/href';
import type { Lang } from '../../i18n';
import { REPOSITORY_URL, TEAM } from '../../data';

export function localizedPaths(route = '') {
  return { fr: `/fr/${route}`, en: `/en/${route}` };
}

import { parisDate } from './paris-date';
export { parisDate };

export function schedule(events: EventEntry[], today = parisDate()) {
  const ordered = [...events].sort((a, b) => a.date.localeCompare(b.date));
  return {
    upcoming: ordered.filter((e) => e.date >= today),
    past: ordered.filter((e) => e.date < today).reverse(),
  };
}

export function youtubeId(url: string) {
  try {
    const { hostname, pathname, searchParams } = new URL(url);
    const id =
      hostname === 'youtu.be'
        ? pathname.slice(1)
        : ['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(hostname)
          ? pathname === '/watch'
            ? searchParams.get('v')
            : pathname.match(/^\/(?:live|embed|shorts)\/([^/]+)$/)?.[1]
          : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function recordings(event: EventEntry) {
  return event.resources.flatMap((link) => {
    const id = youtubeId(link.url);
    return id ? [{ ...link, id }] : [];
  });
}

export function folderUrl(event: EventEntry) {
  return `${REPOSITORY_URL}/tree/main/${encodeURIComponent(event.folder)}`;
}

// These forms occur under different spellings in the episode READMEs.
const displayNames: Record<string, string> = {
  'simon-timssale-bourrioux-746a1aa5': 'Simon Timssale-Bourrioux',
  wetterenremi: 'Rémi Wetteren',
  'florian-dutronc-6a80a730': 'Florian Dutronc',
};

export function person(link: Link) {
  // The legacy Speaker sections also list employers, products and other resources.
  const profile = link.url.match(/^https?:\/\/(?:[a-z]+\.)?linkedin\.com\/in\/([^/?#]+)/i);
  if (!profile) return null;
  const slug = profile[1]!.toLowerCase();
  const name = displayNames[slug] ?? link.label.replace(/\s*\([^)]*\)$/, '');
  return { slug: decodeHref(slug), name, url: link.url };
}

export function eventPeople(event: EventEntry) {
  const people = event.speakers.map(person).filter((p) => p !== null);
  return [...new Map(people.map((p) => [p.slug, p])).values()];
}

export function directory(events: EventEntry[]) {
  const registry = new Map<string, NonNullable<ReturnType<typeof person>> & { events: EventEntry[] }>();
  for (const event of events) {
    for (const speaker of eventPeople(event)) {
      const entry = registry.get(speaker.slug) ?? { ...speaker, events: [] };
      entry.events.push(event);
      registry.set(speaker.slug, entry);
    }
  }
  return [...registry.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export function speakerPath(lang: Lang, slug: string) {
  return `/${lang}/speakers/${encodeURIComponent(slug)}/`;
}

export function speakerPhoto(slug: string): string | undefined {
  const organizer = TEAM.find((member) => person({ url: member.linkedin, label: member.name })?.slug === slug);
  if (organizer) return organizer.photo;
  const filename = `${slug}.webp`;
  return existsSync(join(process.cwd(), 'public/community/speakers', filename))
    ? `/community/speakers/${encodeURIComponent(filename)}`
    : undefined;
}

export function eventCover(event: EventEntry) {
  return ['s5e01', 's5e02', 's5e03', 's5e04'].includes(event.slug)
    ? `/covers/${event.slug}.webp`
    : event.cover;
}

/** Local poster or title-slide preview, with the original cover as a fallback for new episodes. */
export function eventThumbnail(event: EventEntry) {
  const name = `${event.slug}.webp`;
  return existsSync(join(process.cwd(), 'public', 'covers', name)) ? `/covers/${name}` : event.cover;
}
