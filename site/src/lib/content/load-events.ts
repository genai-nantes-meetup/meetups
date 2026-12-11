import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { parseEventReadme } from './parse-event';
import { parseRootReadme } from './parse-root';
import { scanSlides } from './scan-slides';
import type { EventEntry, Link } from './types';

const README = 'README.md';
/** Episode codes are zero-padded to 2 digits (`S2E01`) while some README links use `S2E1`. */
const EPISODE_PAD = 2;
const EPISODE_PREFIX = /^S(\d+)E(\d+)/i;

/** Normalised episode code (`S2E01`) of a folder name or hint, or null. */
export function episodeCode(name: string): string | null {
  const m = EPISODE_PREFIX.exec(name);
  return m ? `S${Number(m[1])}E${m[2]!.padStart(EPISODE_PAD, '0')}` : null;
}

async function resolveFolder(folders: string[], hint: string): Promise<string | null> {
  if (folders.includes(hint)) return hint;
  const code = episodeCode(hint);
  const matches = code ? folders.filter((f) => episodeCode(f) === code) : [];
  if (matches.length === 0) return null;
  if (matches.length > 1) console.warn(`Several folders share episode code ${code}: using "${matches[0]}"`);
  console.warn(`Folder "${hint}" not found: resolved "${matches[0]}" by episode code ${code}`);
  return matches[0]!;
}

async function readEventReadme(dir: string, folder: string) {
  const empty = { speakers: [] as Link[], eventLinks: [] as Link[], resources: [] as Link[] };
  let md: string;
  try {
    md = await readFile(path.join(dir, README), 'utf8');
  } catch (err) {
    console.warn(`Cannot read ${folder}/${README}: ${(err as Error).message}`);
    return empty;
  }
  const parsed = parseEventReadme(md);
  if (parsed.speakers.length + parsed.eventLinks.length + parsed.resources.length === 0) {
    console.warn(`${folder}/${README} has no speakers, event links or resources`);
  }
  const cover = md.match(/<img\b[^>]*\bsrc=["'](https:\/\/[^"']+)["']/i)?.[1]
    ?? md.match(/!\[[^\]]*\]\((https:\/\/[^)]+)\)/)?.[1];
  const venue = md.match(/^(?:Venue|Lieu):\s*(.+)$/im)?.[1]
    ?? md.match(/Merci à (.+?) pour l[’']accueil/i)?.[1];
  return { ...parsed, cover, venue };
}

export async function loadEvents(repoRoot: string): Promise<EventEntry[]> {
  const rootMd = await readFile(path.join(repoRoot, README), 'utf8');
  const folders = (await readdir(repoRoot, { withFileTypes: true }))
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();

  const events: EventEntry[] = [];
  const seenSlugs = new Set<string>();
  for (const item of parseRootReadme(rootMd)) {
    const folder = await resolveFolder(folders, item.folderHint);
    const code = folder ? episodeCode(folder) : null;
    if (!folder || !code) {
      console.warn(`Skipping "${item.title}": no folder found for "${item.folderHint}"`);
      continue;
    }
    let slug = code.toLowerCase();
    if (seenSlugs.has(slug)) {
      console.warn(`Duplicate slug ${slug} for "${item.title}": appending a suffix`);
      let n = 2;
      while (seenSlugs.has(`${slug}-${n}`)) n++;
      slug = `${slug}-${n}`;
    }
    seenSlugs.add(slug);

    const dir = path.join(repoRoot, folder);
    const parsed = await readEventReadme(dir, folder);
    const slides = await scanSlides(dir, parsed.resources);
    events.push({
      slug,
      code,
      date: item.date,
      year: Number(item.date.slice(0, 4)),
      title: item.title,
      folder,
      ...parsed,
      slides,
    });
  }
  return events.sort((a, b) => b.date.localeCompare(a.date) || b.code.localeCompare(a.code));
}
