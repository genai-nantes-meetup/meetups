import { en } from './en';
import { fr, type Key } from './fr';
import type { Lang } from './locales';

export { DEFAULT_LANG, LANGS, LANG_NAMES, isLang, type Lang } from './locales';
export type { Key };

/** Every language must define exactly the keys of the French dictionary. */
export type Dictionary = Record<Key, string>;

const DICTIONARIES: Record<Lang, Dictionary> = { fr, en };

const COUNT_PLACEHOLDER = '{count}';

export function t(lang: Lang, key: Key): string {
  return DICTIONARIES[lang][key];
}

/** Replaces `{name}` placeholders; a placeholder without a value is a bug, so it throws. */
export function tFormat(lang: Lang, key: Key, values: Record<string, string>): string {
  return t(lang, key).replace(/\{(\w+)\}/g, (_match, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`Missing value "${name}" for key "${key}"`);
    return value;
  });
}

/** "1 slide" / "2 slides", following each language's plural rule (French: 0 is singular). */
export function slideCount(lang: Lang, count: number): string {
  const key: Key = new Intl.PluralRules(lang).select(count) === 'one' ? 'slides.one' : 'slides.other';
  return t(lang, key).replace(COUNT_PLACEHOLDER, String(count));
}

/** ISO `YYYY-MM-DD` to a long date. UTC keeps the day from shifting with the build machine's timezone. */
export function formatDate(iso: string, lang: Lang): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return new Intl.DateTimeFormat(lang, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
