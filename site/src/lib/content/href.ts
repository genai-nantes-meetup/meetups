import path from 'node:path';

/** Matches a URL scheme (`https:`, `mailto:`) or a protocol-relative `//` prefix. */
const REMOTE_PREFIX = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

/**
 * Percent-decodes an href. `+` stays a literal plus (it is not a space in a path).
 * Falls back to the raw value with a warning when the escape sequence is malformed.
 */
export function decodeHref(href: string): string {
  try {
    return decodeURIComponent(href);
  } catch {
    console.warn(`Cannot percent-decode href, keeping it raw: ${href}`);
    return href;
  }
}

/**
 * Turns a markdown link target into a normalised POSIX path relative to the event folder,
 * or null when the target is remote or empty.
 */
export function localTarget(url: string): string | null {
  const trimmed = url.trim();
  if (trimmed === '' || REMOTE_PREFIX.test(trimmed)) return null;
  const withoutSuffix = trimmed.replace(/[?#].*$/, '');
  const normalised = path.posix.normalize(decodeHref(withoutSuffix)).replace(/^\.\//, '');
  return normalised.replace(/\/+$/, '');
}
