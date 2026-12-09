import { describe, expect, it } from 'vitest';
import { langSwitchItems } from './lang-switch';
import { communityPath, eventPath, homePath } from './paths';

describe('langSwitchItems', () => {
  it('lists French then English with their own names', () => {
    const items = langSwitchItems('fr', { fr: homePath('fr'), en: homePath('en') });
    expect(items.map((i) => [i.lang, i.label])).toEqual([
      ['fr', 'Français'],
      ['en', 'English'],
    ]);
  });

  it('marks exactly the current language, for each language', () => {
    const pathByLang = { fr: homePath('fr'), en: homePath('en') };
    expect(langSwitchItems('fr', pathByLang).map((i) => i.isCurrent)).toEqual([true, false]);
    expect(langSwitchItems('en', pathByLang).map((i) => i.isCurrent)).toEqual([false, true]);
  });

  it('keeps the event page when switching language', () => {
    const slug = 's5e03';
    const items = langSwitchItems('en', { fr: eventPath('fr', slug), en: eventPath('en', slug) });
    expect(items.map((i) => i.href)).toEqual(['/fr/events/s5e03/', '/en/events/s5e03/']);
  });

  it('keeps the community page when switching language', () => {
    const items = langSwitchItems('fr', { fr: communityPath('fr'), en: communityPath('en') });
    expect(items.map((i) => i.href)).toEqual(['/fr/community/', '/en/community/']);
  });
});
