import { describe, expect, it } from 'vitest';
import { GS_MISSING_MESSAGE } from './compress';
import { describeError } from './describe-error';

describe('describeError', () => {
  it('returns the message of an error without cause', () => {
    expect(describeError(new Error('boom'))).toBe('boom');
  });

  it('prints every cause, outermost first', () => {
    const err = new Error('outer', { cause: new Error('middle', { cause: new Error('inner') }) });
    expect(describeError(err)).toBe('outer\ncaused by: middle\ncaused by: inner');
  });

  it('prints a non-Error cause', () => {
    expect(describeError(new Error('outer', { cause: 'plain text' }))).toBe('outer\ncaused by: plain text');
  });

  it('keeps the missing-gs message exactly as is, without the spawn error', () => {
    const err = new Error(GS_MISSING_MESSAGE, { cause: new Error('spawn gs ENOENT') });
    expect(describeError(err)).toBe(GS_MISSING_MESSAGE);
  });

  it('survives a cyclic cause chain', () => {
    const a = new Error('a');
    const b = new Error('b', { cause: a });
    a.cause = b;
    expect(describeError(a)).toBe('a\ncaused by: b');
  });

  it('handles a thrown non-Error', () => {
    expect(describeError(undefined)).toBe('undefined');
    expect(describeError('x')).toBe('x');
  });
});
