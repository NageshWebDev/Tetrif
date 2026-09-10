export const SLOW_MAX = 10;

/** How many normal tetromino turns receive half fall speed. */
export const SLOW_PIECE_COUNT = 3;

/** Add cleared lines to charge, clamped at SLOW_MAX (no overflow). */
export function addSlowCharge(charge: number, lines: number): number {
  if (lines <= 0) return Math.max(0, Math.min(SLOW_MAX, charge));
  return Math.min(SLOW_MAX, Math.max(0, charge) + lines);
}

export function isSlowReady(charge: number): boolean {
  return charge >= SLOW_MAX;
}

/**
 * Automatic fall interval while Slow is active: 50% movement speed =
 * double the current level's normal interval (not a fixed snapshot).
 */
export function effectiveFallMs(
  baseFallMs: number,
  slowPiecesRemaining: number,
): number {
  if (slowPiecesRemaining <= 0) return baseFallMs;
  return baseFallMs * 2;
}
