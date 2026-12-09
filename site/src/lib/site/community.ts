/**
 * Organizers and partners shown on the community page.
 * Mirrors the `## Organisateurs` and `## Partenaires` sections of the repository root README:
 * update by hand when they change (the README is HTML tables, not worth parsing).
 * Images are web-optimized copies under `public/community/`; originals stay in the root `assets/`
 * and in `assets-src/community/`. `community.test.ts` checks every referenced file exists.
 */
export type TeamMember = {
  name: string;
  /** LinkedIn profile URL. */
  linkedin: string;
  /** Site path of the square photo under `public/`. */
  photo: string;
};

export type Partner = {
  /** Visible name, also the logo's alt text (the link text is the logo alone). */
  name: string;
  url: string;
  /** Site path of the logo under `public/`. */
  logo: string;
  /** Intrinsic size of the optimized file, lets the browser reserve space. */
  width: number;
  height: number;
};

/** Side of the square team photos (px): the optimized copies are 256 px, except Simon's 200 px original. */
export const TEAM_PHOTO_SIZE = 256;

export const TEAM: TeamMember[] = [
  {
    name: 'Maxime Pitussi',
    linkedin: 'https://www.linkedin.com/in/maximepitussi',
    photo: '/community/team/maxime-optimized.webp',
  },
  {
    name: 'Samuel Berthe',
    linkedin: 'https://www.linkedin.com/in/samuelberthe/',
    photo: '/community/team/samuel-optimized.webp',
  },
  {
    name: 'Simon Timssale',
    linkedin: 'https://www.linkedin.com/in/simon-timssale-bourrioux-746a1aa5',
    photo: '/community/team/simon-optimized.webp',
  },
  {
    name: 'Dorian Ouvrard',
    linkedin: 'https://www.linkedin.com/in/dorian-ouvrard',
    photo: '/community/team/dorian-optimized.webp',
  },
  {
    name: 'Remi Wetteren',
    linkedin: 'https://www.linkedin.com/in/wetterenremi',
    photo: '/community/team/remi-optimized.webp',
  },
];

/**
 * Names come from the link domain or the logo itself, not from the README `title` attributes,
 * which are wrong (the SII cell says "RCA") or odd ("_icilundi" is the logo text).
 */
export const PARTNERS: Partner[] = [
  {
    name: 'SII',
    url: 'https://sii-group.com/fr-FR/sii-atlantique-devoile-ses-nouveaux-locaux',
    logo: '/community/partners/SII-optimized.webp',
    width: 320,
    height: 211,
  },
  {
    name: 'Lonestone',
    url: 'https://www.lonestone.io/',
    logo: '/community/partners/lonestone-optimized.webp',
    width: 320,
    height: 48,
  },
  {
    name: 'Externatic',
    url: 'https://www.externatic.fr/',
    logo: '/community/partners/externatic_horizontal-optimized.webp',
    width: 320,
    height: 55,
  },
  {
    name: 'Techtown',
    url: 'https://techtown.fr/',
    logo: '/community/partners/techtown-optimized.webp',
    width: 320,
    height: 77,
  },
  {
    name: 'RCA',
    url: 'https://rca.fr',
    logo: '/community/partners/RCA-optimized.webp',
    width: 320,
    height: 198,
  },
  {
    name: 'Zenika',
    url: 'https://zenika.com/',
    logo: '/community/partners/zenika-optimized.webp',
    width: 320,
    height: 99,
  },
  {
    // The README links this logo to sfeir.com, which is a mistake: the official site is used.
    name: '_icilundi',
    url: 'https://icilundi.fr/',
    logo: '/community/partners/icilundi-optimized.webp',
    width: 320,
    height: 71,
  },
  {
    // Logo file is not in the README tables; Sfeir is a partner too.
    name: 'Sfeir',
    url: 'https://sfeir.com/',
    logo: '/community/partners/sfeir-optimized.webp',
    width: 320,
    height: 108,
  },
];
