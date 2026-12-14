import { GS_MISSING_MESSAGE } from './compress';

/** Stops a pathological or cyclic `cause` chain from looping; real chains here are 2 or 3 deep. */
const MAX_CAUSE_DEPTH = 10;

function messageOf(value: unknown): string {
  return value instanceof Error ? value.message : String(value);
}

/**
 * One line per error in the `cause` chain, so a real Ghostscript failure stays visible.
 * The missing-Ghostscript message is already actionable and is returned alone.
 */
export function describeError(err: unknown): string {
  const lines = [messageOf(err)];
  if (lines[0] === GS_MISSING_MESSAGE) return lines[0];
  const seen = new Set<unknown>([err]);
  let cause = err instanceof Error ? err.cause : undefined;
  while (cause !== undefined && !seen.has(cause) && lines.length <= MAX_CAUSE_DEPTH) {
    lines.push(`caused by: ${messageOf(cause)}`);
    seen.add(cause);
    cause = cause instanceof Error ? cause.cause : undefined;
  }
  return lines.join('\n');
}
