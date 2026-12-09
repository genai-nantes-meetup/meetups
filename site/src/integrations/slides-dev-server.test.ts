import { describe, expect, it } from 'vitest';
import { resolveSlideFile } from './slides-dev-server';

const ROOT = '/repo';
const EVENTS = [{ slug: 's1e01', folder: 'S1E01 - First' }];

describe('resolveSlideFile', () => {
  it('maps a slug URL to the repo folder, decoding the path', () => {
    expect(resolveSlideFile(EVENTS, ROOT, "/slides/s1e01/Slides%20d'%C3%A9t%C3%A9%20%2B.pdf")).toBe(
      "/repo/S1E01 - First/Slides d'été +.pdf",
    );
  });

  it('maps a nested deck file', () => {
    expect(resolveSlideFile(EVENTS, ROOT, '/slides/s1e01/deck/assets/a.css?x=1')).toBe(
      '/repo/S1E01 - First/deck/assets/a.css',
    );
  });

  it('serves index.html for a deck directory URL with a trailing slash', () => {
    expect(resolveSlideFile(EVENTS, ROOT, '/slides/s1e01/deck/')).toBe('/repo/S1E01 - First/deck/index.html');
    expect(resolveSlideFile(EVENTS, ROOT, '/slides/s1e01/deck/sub/?x=1')).toBe(
      '/repo/S1E01 - First/deck/sub/index.html',
    );
  });

  it('keeps a directory URL inside the event folder', () => {
    expect(resolveSlideFile(EVENTS, ROOT, '/slides/s1e01/../')).toBeNull();
    expect(resolveSlideFile(EVENTS, ROOT, '/slides/s1e01/%2e%2e/')).toBeNull();
    expect(resolveSlideFile(EVENTS, ROOT, '/slides/s1e01/deck/../../')).toBeNull();
  });

  it('returns null for an unknown slug', () => {
    expect(resolveSlideFile(EVENTS, ROOT, '/slides/nope/a.pdf')).toBeNull();
  });

  it('returns null for a path outside the slides prefix or without a file', () => {
    expect(resolveSlideFile(EVENTS, ROOT, '/fr/')).toBeNull();
    expect(resolveSlideFile(EVENTS, ROOT, '/slides/s1e01/')).toBeNull();
    expect(resolveSlideFile(EVENTS, ROOT, '/slides/s1e01')).toBeNull();
  });

  it('rejects path traversal, including encoded', () => {
    expect(resolveSlideFile(EVENTS, ROOT, '/slides/s1e01/../README.md')).toBeNull();
    expect(resolveSlideFile(EVENTS, ROOT, '/slides/s1e01/%2e%2e/README.md')).toBeNull();
  });

  it('returns null for malformed percent-encoding', () => {
    expect(resolveSlideFile(EVENTS, ROOT, '/slides/s1e01/%E0%A4%A')).toBeNull();
  });
});
