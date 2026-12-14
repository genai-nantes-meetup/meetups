import { describe, expect, it } from 'vitest';
import { arrowKeyAction, INITIAL_VIEWER_STATE, type KeyModifiers, type ViewerState } from './viewer-state';

const NO_MODIFIER: KeyModifiers = { altKey: false, ctrlKey: false, metaKey: false, shiftKey: false };
const ready = (page: number, pageCount: number): ViewerState => ({ status: 'ready', page, pageCount });

describe('arrowKeyAction', () => {
  it('moves forward and back in the middle of the document', () => {
    expect(arrowKeyAction('ArrowRight', NO_MODIFIER, ready(2, 5))).toBe('next');
    expect(arrowKeyAction('ArrowLeft', NO_MODIFIER, ready(2, 5))).toBe('prev');
  });

  it('leaves the key alone when the page would not change', () => {
    expect(arrowKeyAction('ArrowLeft', NO_MODIFIER, ready(1, 5))).toBeNull();
    expect(arrowKeyAction('ArrowRight', NO_MODIFIER, ready(5, 5))).toBeNull();
    expect(arrowKeyAction('ArrowRight', NO_MODIFIER, ready(1, 1))).toBeNull();
  });

  it('acts on the pivot pages 2 and pageCount - 1', () => {
    expect(arrowKeyAction('ArrowLeft', NO_MODIFIER, ready(2, 5))).toBe('prev');
    expect(arrowKeyAction('ArrowRight', NO_MODIFIER, ready(4, 5))).toBe('next');
  });

  it.each(['altKey', 'ctrlKey', 'metaKey', 'shiftKey'] as const)('ignores %s presses', (modifier) => {
    expect(arrowKeyAction('ArrowRight', { ...NO_MODIFIER, [modifier]: true }, ready(2, 5))).toBeNull();
  });

  it('ignores other keys', () => {
    expect(arrowKeyAction('ArrowUp', NO_MODIFIER, ready(2, 5))).toBeNull();
    expect(arrowKeyAction('a', NO_MODIFIER, ready(2, 5))).toBeNull();
    expect(arrowKeyAction('', NO_MODIFIER, ready(2, 5))).toBeNull();
  });

  it('ignores keys until the document is ready', () => {
    expect(arrowKeyAction('ArrowRight', NO_MODIFIER, INITIAL_VIEWER_STATE)).toBeNull();
    expect(arrowKeyAction('ArrowRight', NO_MODIFIER, { status: 'loading', page: 1, pageCount: 0 })).toBeNull();
    expect(arrowKeyAction('ArrowRight', NO_MODIFIER, { status: 'error', page: 1, pageCount: 0 })).toBeNull();
  });
});
