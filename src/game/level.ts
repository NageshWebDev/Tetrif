/** Lines cleared per level-up. Lower = faster route to high speed. */
export const LINES_PER_LEVEL = 6;

/** Level from total lines cleared, starting at 1. */
export function levelFromLines(linesCleared: number): number {
  return Math.floor(Math.max(0, linesCleared) / LINES_PER_LEVEL) + 1;
}

/**
 * Soft-drop / gravity tick interval (ms) by level.
 * Gentle ramp so mid/high levels stay playable for longer runs.
 * Blitz treats effective level ~+4 and floors a bit harder.
 */
export function fallMsForLevel(level: number, blitz = false): number {
  const lv = Math.max(1, level) + (blitz ? 4 : 0);
  const floor = blitz ? 90 : 120;
  // L1 ≈ 700ms; ~28ms faster each level → soft floor near L22.
  return Math.max(floor, Math.round(700 - (lv - 1) * 28));
}

/** Display speed 1–20 for the HUD (maps from fall interval). */
export function speedFromLevel(level: number): number {
  return Math.min(20, Math.max(1, level));
}
