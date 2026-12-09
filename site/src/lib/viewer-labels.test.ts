import { describe, expect, it } from 'vitest';
import { formatMegabytes, formatPageLabel } from './viewer-labels';

describe('formatPageLabel', () => {
  it('fills both placeholders', () => {
    expect(formatPageLabel('Page {page} of {count}', 3, 12)).toBe('Page 3 of 12');
  });
});

describe('formatMegabytes', () => {
  it('formats a large file with one decimal', () => {
    expect(formatMegabytes(38 * 1024 * 1024 + 200_000, 'en')).toMatch(/^38\.\d\s?MB$/);
  });

  it('formats zero bytes', () => {
    expect(formatMegabytes(0, 'en')).toMatch(/^0\s?MB$/);
  });
});
