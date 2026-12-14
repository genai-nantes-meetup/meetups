import { describe, expect, it } from 'vitest';
import { MAX_FILE_BYTES, MAX_FILE_COUNT, checkLimits } from './limits';

describe('checkLimits', () => {
  it('passes a file of exactly the maximum size', () => {
    expect(checkLimits([{ path: 'a.pdf', bytes: MAX_FILE_BYTES }])).toEqual([]);
  });

  it('reports the path of a file one byte over the maximum', () => {
    const out = checkLimits([{ path: 'slides/s1/big.pdf', bytes: MAX_FILE_BYTES + 1 }]);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain('slides/s1/big.pdf');
  });

  it('passes zero files', () => {
    expect(checkLimits([])).toEqual([]);
  });

  it('passes exactly the maximum file count', () => {
    const files = Array.from({ length: MAX_FILE_COUNT }, (_, i) => ({ path: `f${i}`, bytes: 1 }));
    expect(checkLimits(files)).toEqual([]);
  });

  it('reports the count when one file over the maximum count', () => {
    const files = Array.from({ length: MAX_FILE_COUNT + 1 }, (_, i) => ({ path: `f${i}`, bytes: 1 }));
    const out = checkLimits(files);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(String(MAX_FILE_COUNT + 1));
  });

  it('reports both violations together', () => {
    const files = Array.from({ length: MAX_FILE_COUNT + 1 }, (_, i) => ({ path: `f${i}`, bytes: i === 0 ? MAX_FILE_BYTES + 1 : 1 }));
    expect(checkLimits(files)).toHaveLength(2);
  });
});
