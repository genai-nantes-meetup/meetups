import { describe, expect, it } from 'vitest';
import { pageTitle } from './page-title';

describe('pageTitle', () => {
  it('joins label and site name with a pipe in both languages', () => {
    expect(pageTitle('fr', 'Communauté')).toBe('Communauté | GenAI Nantes');
    expect(pageTitle('en', 'Community')).toBe('Community | GenAI Nantes');
  });

  it('keeps the separator for an empty label', () => {
    expect(pageTitle('en', '')).toBe(' | GenAI Nantes');
  });
});
