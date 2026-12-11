import { isSafeUrl } from './safe-url';
import type { Link } from './types';

type SectionKey = 'speakers' | 'eventLinks' | 'resources';

/** Section headers as written in event READMEs (`Speaker:` and `Speakers:` both occur). */
const SECTION_HEADER = /^(speakers?|event|resources)\s*:\s*$/i;
const SECTION_BY_NAME: Record<string, SectionKey> = {
  speaker: 'speakers',
  speakers: 'speakers',
  event: 'eventLinks',
  resources: 'resources',
};
const BULLET = /^\s*[-*]\s+(.*)$/;
const MARKDOWN_LINK = /\[([^\]]*)\]\(([^)]*)\)/g;

/** Extracts every non-empty link of a bullet; a multi-link line is labelled `prefix (label)`. */
function linksOfBullet(text: string): Link[] {
  const found = [...text.matchAll(MARKDOWN_LINK)]
    .map((m) => ({ label: m[1]!.trim(), url: m[2]!.trim(), index: m.index }))
    .filter((l) => l.url !== '' && isSafeUrl(l.url));
  if (found.length === 0) return [];
  const allLinksCount = [...text.matchAll(MARKDOWN_LINK)].length;
  const firstIndex = text.indexOf('[');
  const prefix = text.slice(0, firstIndex).replace(/:\s*$/, '').trim();
  if (allLinksCount > 1 && prefix !== '') {
    return found.map((l) => ({ label: `${prefix} (${l.label})`, url: l.url }));
  }
  return found.map((l) => ({ label: l.label, url: l.url }));
}

export function parseEventReadme(md: string): {
  speakers: Link[];
  eventLinks: Link[];
  resources: Link[];
} {
  const result: Record<SectionKey, Link[]> = { speakers: [], eventLinks: [], resources: [] };
  let current: SectionKey | null = null;
  for (const line of md.split(/\r?\n/)) {
    if (/^Replay\s*:/i.test(line.trim())) {
      result.resources.push(...linksOfBullet(line.trim()));
      current = null;
      continue;
    }
    const header = SECTION_HEADER.exec(line.trim());
    if (header) {
      current = SECTION_BY_NAME[header[1]!.toLowerCase()]!;
      continue;
    }
    if (line.trim() === '') continue;
    const bullet = BULLET.exec(line);
    if (!bullet) {
      // Any other text (title, thanks, images) ends the current section.
      current = null;
      continue;
    }
    if (current) result[current].push(...linksOfBullet(bullet[1]!));
  }
  return result;
}
