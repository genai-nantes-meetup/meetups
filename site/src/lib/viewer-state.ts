export type ViewerStatus = 'idle' | 'loading' | 'ready' | 'error';

export type ViewerState = {
  status: ViewerStatus;
  /** 1-based current page; always within [1, pageCount] once ready. */
  page: number;
  /** 0 until the document has loaded. */
  pageCount: number;
};

export type ViewerAction =
  | { type: 'open' }
  | { type: 'loaded'; pageCount: number }
  | { type: 'failed' }
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'goto'; page: number }
  | { type: 'reset' };

const FIRST_PAGE = 1;

export const INITIAL_VIEWER_STATE: ViewerState = { status: 'idle', page: FIRST_PAGE, pageCount: 0 };

const ERROR_STATE: ViewerState = { status: 'error', page: FIRST_PAGE, pageCount: 0 };

function clampPage(page: number, pageCount: number): number {
  return Math.min(Math.max(page, FIRST_PAGE), pageCount);
}

/**
 * Pure page-navigation state machine of the PDF viewer.
 * - Navigation actions only apply once the document is ready; otherwise the state is returned as is.
 * - `goto` clamps to [1, pageCount], floors fractions (1.5 -> 1) and ignores non-finite values.
 * - `loaded` only applies while loading: a late load result must not hide an error or a reset.
 * - A page count that is not a positive integer is an error (an empty PDF cannot be shown).
 */
export function viewerReducer(state: ViewerState, action: ViewerAction): ViewerState {
  switch (action.type) {
    case 'open':
      return state.status === 'idle' || state.status === 'error'
        ? { status: 'loading', page: FIRST_PAGE, pageCount: 0 }
        : state;
    case 'loaded':
      if (state.status !== 'loading') return state;
      return Number.isInteger(action.pageCount) && action.pageCount > 0
        ? { status: 'ready', page: FIRST_PAGE, pageCount: action.pageCount }
        : ERROR_STATE;
    case 'failed':
      return state.status === 'loading' || state.status === 'ready' ? ERROR_STATE : state;
    case 'next':
      return state.status === 'ready'
        ? { ...state, page: clampPage(state.page + 1, state.pageCount) }
        : state;
    case 'prev':
      return state.status === 'ready'
        ? { ...state, page: clampPage(state.page - 1, state.pageCount) }
        : state;
    case 'goto':
      if (state.status !== 'ready' || !Number.isFinite(action.page)) return state;
      return { ...state, page: clampPage(Math.floor(action.page), state.pageCount) };
    case 'reset':
      return INITIAL_VIEWER_STATE;
  }
}

/** Modifier keys of a keyboard event, the only part the arrow-key helper reads. */
export type KeyModifiers = { altKey: boolean; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean };

/**
 * Page action for an arrow key press, or null when the key must be left to the browser.
 * Null for modified presses (Alt, Ctrl, Meta, Shift: browser and assistive-tech shortcuts), for
 * other keys, and when the page would not change (not ready, already on the first or last page),
 * so `preventDefault` is only called when the viewer actually moves.
 */
export function arrowKeyAction(
  key: string,
  modifiers: KeyModifiers,
  state: ViewerState,
): 'next' | 'prev' | null {
  if (state.status !== 'ready') return null;
  if (modifiers.altKey || modifiers.ctrlKey || modifiers.metaKey || modifiers.shiftKey) return null;
  if (key === 'ArrowRight') return state.page < state.pageCount ? 'next' : null;
  if (key === 'ArrowLeft') return state.page > FIRST_PAGE ? 'prev' : null;
  return null;
}
