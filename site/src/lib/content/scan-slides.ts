import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { localTarget } from './href';
import type { Link, Slide } from './types';

const DECK_ENTRY = 'index.html';
const PDF_EXT = '.pdf';
const HTML_EXT = '.html';

/** Sums the size of every file below `dir`, recursively. */
async function dirBytes(dir: string): Promise<number> {
  let total = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    total += entry.isDirectory() ? await dirBytes(full) : (await stat(full)).size;
  }
  return total;
}

export async function scanSlides(eventDir: string, resources: Link[]): Promise<Slide[]> {
  // Resource label by normalised local target; a deck is matched by its folder or its index.html.
  const labelByTarget = new Map<string, string>();
  for (const resource of resources) {
    const target = localTarget(resource.url);
    if (target !== null && !labelByTarget.has(target)) labelByTarget.set(target, resource.label);
  }

  const slides: Slide[] = [];
  for (const entry of await readdir(eventDir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(eventDir, entry.name);
    const lower = entry.name.toLowerCase();
    if (entry.isDirectory()) {
      const entryFile = path.join(full, DECK_ENTRY);
      const hasEntry = await stat(entryFile).then((s) => s.isFile(), () => false);
      if (!hasEntry) continue;
      const file = `${entry.name}/${DECK_ENTRY}`;
      slides.push({
        title: labelByTarget.get(entry.name) ?? labelByTarget.get(file) ?? entry.name,
        kind: 'deck',
        file,
        bytes: await dirBytes(full),
      });
    } else if (lower.endsWith(PDF_EXT) || lower.endsWith(HTML_EXT)) {
      const ext = path.extname(entry.name);
      slides.push({
        title: labelByTarget.get(entry.name) ?? path.basename(entry.name, ext),
        kind: lower.endsWith(PDF_EXT) ? 'pdf' : 'html',
        file: entry.name,
        bytes: (await stat(full)).size,
      });
    }
  }
  return slides.sort((a, b) => a.file.localeCompare(b.file));
}
