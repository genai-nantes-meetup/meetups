export type Link = { label: string; url: string };

export type Slide = {
  title: string;
  kind: 'pdf' | 'html' | 'deck';
  /** Path relative to the event folder, POSIX separators, not URL-encoded. */
  file: string;
  /** File size in bytes; for a deck, the sum of every nested file. */
  bytes: number;
};

export type EventEntry = {
  /** Lowercase episode code, e.g. `s5e04`. */
  slug: string;
  /** Normalised episode code, e.g. `S5E04`. */
  code: string;
  /** ISO date `YYYY-MM-DD`. */
  date: string;
  year: number;
  title: string;
  /** Real folder name at the repo root. */
  folder: string;
  cover?: string;
  venue?: string;
  speakers: Link[];
  eventLinks: Link[];
  resources: Link[];
  slides: Slide[];
};
