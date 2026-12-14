/** French is first and default: the community is based in Nantes. */
export const LANGS = ['fr', 'en'] as const;

export type Lang = (typeof LANGS)[number];

export const DEFAULT_LANG: Lang = 'fr';

export function isLang(value: unknown): value is Lang {
  return LANGS.some((lang) => lang === value);
}

/** Native names, shown in the language switch; they are never translated. */
export const LANG_NAMES: Record<Lang, string> = {
  fr: 'Français',
  en: 'English',
};
