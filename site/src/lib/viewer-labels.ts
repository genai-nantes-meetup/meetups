/** A slide as the island receives it: already resolved on the server, so no server-only import is needed. */
export type ViewerSlide = {
  title: string;
  kind: 'pdf' | 'html' | 'deck';
  /** Public, percent-encoded URL under `/slides/<slug>/`. */
  url: string;
  bytes: number;
  preview?: string;
};

/** Translated UI strings, resolved on the server so the island never bundles the dictionaries. */
export type ViewerLabels = {
  region: string;
  choose: string;
  open: string;
  close: string;
  loading: string;
  prev: string;
  next: string;
  download: string;
  openInNewTab: string;
  error: string;
  /** Contains `{page}` and `{count}` placeholders. */
  pageLabel: string;
  kind: Record<ViewerSlide['kind'], string>;
};

/** Replaces `{page}` / `{count}` in `ViewerLabels.pageLabel`. */
export function formatPageLabel(template: string, page: number, count: number): string {
  return template.replace('{page}', String(page)).replace('{count}', String(count));
}

const BYTES_PER_MEGABYTE = 1024 * 1024;

/** "38.2 MB" / "38,2 Mo" size shown next to the Open button so visitors know a big file is coming. */
export function formatMegabytes(bytes: number, lang: string): string {
  return new Intl.NumberFormat(lang, {
    style: 'unit',
    unit: 'megabyte',
    maximumFractionDigits: 1,
  }).format(bytes / BYTES_PER_MEGABYTE);
}
