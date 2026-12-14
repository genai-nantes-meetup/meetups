import { describe, expect, it } from 'vitest';
import { INITIAL_VIEWER_STATE, viewerReducer, type ViewerState } from './viewer-state';

const ready = (page: number, pageCount: number): ViewerState => ({ status: 'ready', page, pageCount });
const LAST_PAGE = 12;

describe('viewerReducer', () => {
  it('starts idle on page 1', () => {
    expect(INITIAL_VIEWER_STATE).toEqual({ status: 'idle', page: 1, pageCount: 0 });
  });

  it('open moves idle to loading', () => {
    expect(viewerReducer(INITIAL_VIEWER_STATE, { type: 'open' }).status).toBe('loading');
  });

  it('open retries after an error', () => {
    const errored: ViewerState = { status: 'error', page: 1, pageCount: 0 };
    expect(viewerReducer(errored, { type: 'open' })).toEqual({ status: 'loading', page: 1, pageCount: 0 });
  });

  it('loaded stores the page count and shows page 1', () => {
    const loading = viewerReducer(INITIAL_VIEWER_STATE, { type: 'open' });
    expect(viewerReducer(loading, { type: 'loaded', pageCount: LAST_PAGE })).toEqual(ready(1, LAST_PAGE));
  });

  it('loaded with pageCount 0 yields the error state', () => {
    const loading = viewerReducer(INITIAL_VIEWER_STATE, { type: 'open' });
    expect(viewerReducer(loading, { type: 'loaded', pageCount: 0 }).status).toBe('error');
  });

  it('loaded with a negative or NaN pageCount yields the error state', () => {
    const loading = viewerReducer(INITIAL_VIEWER_STATE, { type: 'open' });
    expect(viewerReducer(loading, { type: 'loaded', pageCount: -1 }).status).toBe('error');
    expect(viewerReducer(loading, { type: 'loaded', pageCount: Number.NaN }).status).toBe('error');
  });

  it('loaded after an error is ignored (a late load must not hide the error)', () => {
    const errored: ViewerState = { status: 'error', page: 1, pageCount: 0 };
    expect(viewerReducer(errored, { type: 'loaded', pageCount: LAST_PAGE })).toBe(errored);
  });

  it('failed moves to the error state', () => {
    const loading = viewerReducer(INITIAL_VIEWER_STATE, { type: 'open' });
    expect(viewerReducer(loading, { type: 'failed' }).status).toBe('error');
  });

  it('next advances by one', () => {
    expect(viewerReducer(ready(1, LAST_PAGE), { type: 'next' }).page).toBe(2);
  });

  it('next on the last page stays', () => {
    expect(viewerReducer(ready(LAST_PAGE, LAST_PAGE), { type: 'next' }).page).toBe(LAST_PAGE);
  });

  it('prev goes back by one', () => {
    expect(viewerReducer(ready(5, LAST_PAGE), { type: 'prev' }).page).toBe(4);
  });

  it('prev on page 1 stays', () => {
    expect(viewerReducer(ready(1, LAST_PAGE), { type: 'prev' }).page).toBe(1);
  });

  it('a single-page document stays on page 1 both ways', () => {
    expect(viewerReducer(ready(1, 1), { type: 'next' }).page).toBe(1);
    expect(viewerReducer(ready(1, 1), { type: 'prev' }).page).toBe(1);
  });

  it('goto(999) clamps to the last page', () => {
    expect(viewerReducer(ready(1, LAST_PAGE), { type: 'goto', page: 999 }).page).toBe(LAST_PAGE);
  });

  it('goto(0) and goto(-1) clamp to page 1', () => {
    expect(viewerReducer(ready(5, LAST_PAGE), { type: 'goto', page: 0 }).page).toBe(1);
    expect(viewerReducer(ready(5, LAST_PAGE), { type: 'goto', page: -1 }).page).toBe(1);
  });

  it('goto(NaN) and goto(Infinity) leave the state unchanged', () => {
    const state = ready(5, LAST_PAGE);
    expect(viewerReducer(state, { type: 'goto', page: Number.NaN })).toBe(state);
    expect(viewerReducer(state, { type: 'goto', page: Number.POSITIVE_INFINITY })).toBe(state);
  });

  it('goto(1.5) floors to page 1', () => {
    expect(viewerReducer(ready(5, LAST_PAGE), { type: 'goto', page: 1.5 }).page).toBe(1);
  });

  it('goto the exact bounds', () => {
    expect(viewerReducer(ready(5, LAST_PAGE), { type: 'goto', page: 1 }).page).toBe(1);
    expect(viewerReducer(ready(5, LAST_PAGE), { type: 'goto', page: LAST_PAGE }).page).toBe(LAST_PAGE);
  });

  it('navigation is ignored before the document is ready', () => {
    const loading: ViewerState = { status: 'loading', page: 1, pageCount: 0 };
    expect(viewerReducer(loading, { type: 'next' })).toBe(loading);
    expect(viewerReducer(loading, { type: 'goto', page: 3 })).toBe(loading);
    expect(viewerReducer(INITIAL_VIEWER_STATE, { type: 'prev' })).toBe(INITIAL_VIEWER_STATE);
  });

  it('reset returns to the initial state from any state', () => {
    expect(viewerReducer(ready(7, LAST_PAGE), { type: 'reset' })).toEqual(INITIAL_VIEWER_STATE);
    expect(viewerReducer({ status: 'error', page: 1, pageCount: 0 }, { type: 'reset' })).toEqual(
      INITIAL_VIEWER_STATE,
    );
  });
});
