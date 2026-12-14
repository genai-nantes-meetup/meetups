import { t, type Lang } from '../../i18n';

/** Separates the page label from the site name in every `<title>`. */
export const TITLE_SEPARATOR = ' | ';

/** `Label | GenAI Nantes`: the one place that decides how page titles are built. */
export function pageTitle(lang: Lang, label: string): string {
  return `${label}${TITLE_SEPARATOR}${t(lang, 'site.title')}`;
}
