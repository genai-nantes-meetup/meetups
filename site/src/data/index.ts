/**
 * Typed, validated site data loaded from the JSON files of this folder.
 * Importing this module validates everything: invalid data throws and fails the build.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import partnersJson from './partners.json';
import siteJson from './site.json';
import teamJson from './team.json';
import { validatePartners, validateSite, validateTeam } from './schema';

export type { Partner, SiteData, TeamMember } from './schema';

/** Astro, Vitest and `astro.config.ts` all run from `site/`, and `public/` is served as the site root. */
const PUBLIC_DIR = join(process.cwd(), 'public');

const imageExists = (sitePath: string): boolean => existsSync(join(PUBLIC_DIR, sitePath));

const site = validateSite('site.json', siteJson);

export const SITE_URL = site.siteUrl;
export const REPOSITORY_URL = site.repositoryUrl;
export const MEETUP_URL = site.links.meetup;
export const EVENTBRITE_URL = site.links.eventbrite;
export const LINKEDIN_URL = site.links.linkedin;

export const TEAM = validateTeam('team.json', teamJson, imageExists);
export const PARTNERS = validatePartners('partners.json', partnersJson, imageExists);
