/**
 * URL schemes README links may use. Everything else (`javascript:`, `data:`, `vbscript:`, `file:`...)
 * would run code or leak local content when rendered as an `href`, so such links are dropped.
 */
export const ALLOWED_SCHEMES: ReadonlySet<string> = new Set(['https', 'http', 'mailto']);

/** Characters browsers ignore or strip when parsing a URL (C0 controls, space, DEL): `java\tscript:` is `javascript:`. */
const IGNORED_BY_URL_PARSER = /[\u0000- \u007f]/g;

const SCHEME = /^([a-z][a-z0-9+.-]*):/i;

/**
 * True for a link with an allowed scheme, and for a link without any scheme (relative path,
 * anchor, protocol-relative `//host`), which cannot execute code. The check runs on a copy with the
 * characters browsers ignore removed, so ` javascript:`, `JaVaScRiPt:` and `java\nscript:` are refused.
 */
export function isSafeUrl(url: string): boolean {
  const compact = url.replace(IGNORED_BY_URL_PARSER, '');
  const scheme = SCHEME.exec(compact);
  return scheme === null || ALLOWED_SCHEMES.has(scheme[1]!.toLowerCase());
}
