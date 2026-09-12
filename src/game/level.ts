/** Lines cleared per level-up. Lower = faster route to high speed. */
export const LINES_PER_LEVEL = 6;

/** Level from total lines cleared, starting at 1. */
export function levelFromLines(linesCleared: number): number {
  return Math.floor(Math.max(0, linesCleared) / LINES_PER_LEVEL) + 1;
}

/**
 * Soft-drop / gravity tick interval (ms) by level.
 * Tuned so mid-game feels snappy around ~40–60 lines and hits the floor by ~70–80.
 * Blitz treats effective level ~+4 and floors a bit harder.
 */
export function fallMsForLevel(level: number, blitz = false): number {
  const lv = Math.max(1, level) + (blitz ? 4 : 0);
  const floor = blitz ? 50 : 70;
  // L1 ≈ 660ms; ~55ms faster each level → floor near L12.
  return Math.max(floor, Math.round(660 - (lv - 1) * 55));
}

/** Display speed 1–20 for the HUD (maps from fall interval). */
export function speedFromLevel(level: number): number {
  return Math.min(20, Math.max(1, level));
}
