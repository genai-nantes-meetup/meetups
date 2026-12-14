import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PARTNERS, TEAM } from './community';

/** Vitest runs from `site/`, and public assets are served from `site/public/`. */
const PUBLIC_DIR = join(process.cwd(), 'public');

const entries = [
  ...TEAM.map((m) => ({ kind: 'team', name: m.name, url: m.linkedin, image: m.photo })),
  ...PARTNERS.map((p) => ({ kind: 'partner', name: p.name, url: p.url, image: p.logo })),
];

describe('community data', () => {
  it('lists the 5 organizers and the partners', () => {
    expect(TEAM).toHaveLength(5);
    expect(PARTNERS.length).toBeGreaterThan(0);
  });

  it.each(entries)('$kind "$name" has non-empty fields and an https URL', ({ name, url, image }) => {
    expect(name.trim()).not.toBe('');
    expect(image.trim()).not.toBe('');
    expect(url.startsWith('https://')).toBe(true);
    expect(() => new URL(url)).not.toThrow();
  });

  it.each(entries)('$kind "$name" image exists under public/', ({ image }) => {
    expect(image.startsWith('/')).toBe(true);
    expect(existsSync(join(PUBLIC_DIR, image))).toBe(true);
  });

  it('has unique names within each list', () => {
    expect(new Set(TEAM.map((m) => m.name)).size).toBe(TEAM.length);
    expect(new Set(PARTNERS.map((p) => p.name)).size).toBe(PARTNERS.length);
  });

  it('gives every logo positive integer dimensions', () => {
    for (const p of PARTNERS) {
      expect(Number.isInteger(p.width) && p.width > 0).toBe(true);
      expect(Number.isInteger(p.height) && p.height > 0).toBe(true);
    }
  });
});
