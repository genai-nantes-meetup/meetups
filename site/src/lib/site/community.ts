/**
 * Organizers and partners shown on the community page.
 * The data lives in `src/data/team.json` and `src/data/partners.json` (validated at load), and
 * mirrors the `## Organisateurs` and `## Partenaires` sections of the repository root README:
 * update by hand when they change (the README is HTML tables, not worth parsing).
 * Partner names come from the link domain or the logo itself, not from the README `title`
 * attributes, which are wrong (the SII cell says "RCA") or odd ("_icilundi" is the logo text).
 * The README links the _icilundi logo to sfeir.com by mistake: the official site is used.
 * Sfeir's logo is not in the README tables; Sfeir is a partner too.
 * Images are web-optimized copies under `public/community/`; originals stay in the root `assets/`
 * and in `assets-src/community/`. `community.test.ts` checks every referenced file exists.
 */
export { PARTNERS, TEAM } from '../../data';
export type { Partner, TeamMember } from '../../data';

/** Side of the square team photos (px): the optimized copies are 256 px, except Simon's 200 px original. */
export const TEAM_PHOTO_SIZE = 256;
