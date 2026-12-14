import { LANGS, LANG_NAMES, type Lang } from '../../i18n/locales';

export type LangSwitchItem = {
  lang: Lang;
  /** Path of the current page in that language. */
  href: string;
  /** The language's own name, used as the accessible name of its flag. */
  label: string;
  isCurrent: boolean;
};

/** One item per supported language, in `LANGS` order, flagging the page's current language. */
export function langSwitchItems(
  current: Lang,
  pathByLang: Record<Lang, string>,
): LangSwitchItem[] {
  return LANGS.map((lang) => ({
    lang,
    href: pathByLang[lang],
    label: LANG_NAMES[lang],
    isCurrent: lang === current,
  }));
}
