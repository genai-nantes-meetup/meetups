import { posix } from 'node:path';

/**
 * Hand-written validators for the JSON files in this folder. Every failure throws a `DataError`
 * naming the file, the entry and the field, so a bad edit fails the build with an actionable message.
 */

export type SiteData = {
  siteUrl: string;
  repositoryUrl: string;
  links: { meetup: string; eventbrite: string; linkedin: string };
};

export type TeamMember = {
  name: string;
  /** LinkedIn profile URL. */
  linkedin: string;
  /** Site path of the square photo under `public/`. */
  photo: string;
};

export type SponsorshipTier = 'major' | 'minor' | 'unrecorded' | 'turbo-platinum' | 'hyper-platinum';

export type Partner = {
  years: Record<string, SponsorshipTier>;
  /** Visible name, also the logo's alt text (the link text is the logo alone). */
  name: string;
  url: string;
  /** Site path of the logo under `public/`. */
  logo: string;
  /** Intrinsic size of the optimized file, lets the browser reserve space. */
  width: number;
  height: number;
};

/** Every community image is served from this folder of `public/`; the guard keeps strays out. */
export const COMMUNITY_IMAGE_PREFIX = '/community/';

/** Only secure URLs are allowed: the site is served over HTTPS and links must not downgrade. */
const HTTPS_PREFIX = 'https://';

/** Path segment and separator that let a site path climb out of `public/community/`. */
const PARENT_SEGMENT = '..';
const BACKSLASH = '\\';

export class DataError extends Error {
  constructor(file: string, where: string, problem: string) {
    super(`${file}: ${where}: ${problem}`);
    this.name = 'DataError';
  }
}

/** Reports whether a site path (e.g. `/community/team/a.webp`) exists under `public/`. */
export type ImageExists = (sitePath: string) => boolean;

type Record_ = Record<string, unknown>;

function asRecord(file: string, where: string, value: unknown): Record_ {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new DataError(file, where, 'expected an object');
  }
  return value as Record_;
}

function asArray(file: string, value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new DataError(file, 'root', 'expected an array');
  return value;
}

function text(file: string, where: string, obj: Record_, field: string): string {
  if (!(field in obj)) throw new DataError(file, where, `missing field "${field}"`);
  const value = obj[field];
  if (typeof value !== 'string') throw new DataError(file, where, `field "${field}" must be a string`);
  if (value.trim() === '') throw new DataError(file, where, `field "${field}" must not be empty`);
  return value;
}

function httpsUrl(file: string, where: string, obj: Record_, field: string): string {
  const value = text(file, where, obj, field);
  if (!value.startsWith(HTTPS_PREFIX)) {
    throw new DataError(file, where, `field "${field}" must start with ${HTTPS_PREFIX} (got "${value}")`);
  }
  try {
    new URL(value);
  } catch {
    throw new DataError(file, where, `field "${field}" is not a valid URL ("${value}")`);
  }
  return value;
}

/**
 * An https origin and nothing else: `new URL(path, siteUrl)` drops any path part of the base, so
 * `https://host/sub` would silently build wrong canonical URLs. `URL.origin` has no path, query,
 * hash or trailing slash, so the value must equal it exactly.
 */
function originUrl(file: string, where: string, obj: Record_, field: string): string {
  const value = httpsUrl(file, where, obj, field);
  if (new URL(value).origin !== value) {
    throw new DataError(
      file,
      where,
      `field "${field}" must be an origin only, with no path, query, hash or trailing slash (got "${value}")`,
    );
  }
  return value;
}

function imagePath(
  file: string,
  where: string,
  obj: Record_,
  field: string,
  exists: ImageExists,
): string {
  const value = text(file, where, obj, field);
  // Reject traversal before the prefix check: `/community/../../package.json` starts with the prefix.
  if (value.includes(BACKSLASH) || value.split('/').includes(PARENT_SEGMENT) || posix.normalize(value) !== value) {
    throw new DataError(file, where, `field "${field}" must be a normalized path without ".." or backslash (got "${value}")`);
  }
  if (!value.startsWith(COMMUNITY_IMAGE_PREFIX)) {
    throw new DataError(file, where, `field "${field}" must start with ${COMMUNITY_IMAGE_PREFIX} (got "${value}")`);
  }
  if (!exists(value)) {
    throw new DataError(file, where, `field "${field}" points to a missing file under public/ ("${value}")`);
  }
  return value;
}

function positiveInt(file: string, where: string, obj: Record_, field: string): number {
  if (!(field in obj)) throw new DataError(file, where, `missing field "${field}"`);
  const value = obj[field];
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new DataError(file, where, `field "${field}" must be a positive integer`);
  }
  return value;
}

/** Builds the per-entry label `[index] "name"` (name omitted when unusable). */
function label(index: number, entry: Record_): string {
  const name = typeof entry.name === 'string' && entry.name.trim() !== '' ? ` "${entry.name}"` : '';
  return `entry ${index}${name}`;
}

function assertUniqueName(file: string, where: string, name: string, seen: Set<string>): void {
  if (seen.has(name)) throw new DataError(file, where, `duplicate name "${name}"`);
  seen.add(name);
}

export function validateSite(file: string, raw: unknown): SiteData {
  const root = asRecord(file, 'root', raw);
  const links = asRecord(file, 'links', root.links);
  return {
    siteUrl: originUrl(file, 'root', root, 'siteUrl'),
    repositoryUrl: httpsUrl(file, 'root', root, 'repositoryUrl'),
    links: {
      meetup: httpsUrl(file, 'links', links, 'meetup'),
      eventbrite: httpsUrl(file, 'links', links, 'eventbrite'),
      linkedin: httpsUrl(file, 'links', links, 'linkedin'),
    },
  };
}

export function validateTeam(file: string, raw: unknown, exists: ImageExists): TeamMember[] {
  const seen = new Set<string>();
  return asArray(file, raw).map((item, index) => {
    const entry = asRecord(file, `entry ${index}`, item);
    const where = label(index, entry);
    const name = text(file, where, entry, 'name');
    assertUniqueName(file, where, name, seen);
    return {
      name,
      linkedin: httpsUrl(file, where, entry, 'linkedin'),
      photo: imagePath(file, where, entry, 'photo', exists),
    };
  });
}

function sponsorshipYears(file: string, where: string, raw: unknown): Partner['years'] {
  const values = asRecord(file, where, raw);
  const years: Partner['years'] = {};
  for (const [year, tier] of Object.entries(values)) {
    if (!/^\d{4}$/.test(year) || (tier !== 'major' && tier !== 'minor' && tier !== 'unrecorded' && tier !== 'turbo-platinum' && tier !== 'hyper-platinum')) {
      throw new DataError(file, where, `invalid sponsorship for ${year}`);
    }
    years[year] = tier;
  }
  return years;
}

export function validatePartners(file: string, raw: unknown, exists: ImageExists): Partner[] {
  const seen = new Set<string>();
  return asArray(file, raw).map((item, index) => {
    const entry = asRecord(file, `entry ${index}`, item);
    const where = label(index, entry);
    const name = text(file, where, entry, 'name');
    assertUniqueName(file, where, name, seen);
    return {
      name,
      url: httpsUrl(file, where, entry, 'url'),
      logo: imagePath(file, where, entry, 'logo', exists),
      width: positiveInt(file, where, entry, 'width'),
      height: positiveInt(file, where, entry, 'height'),
      years: sponsorshipYears(file, where, entry.years),
    };
  });
}
