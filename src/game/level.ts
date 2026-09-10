/** Classic progression: a level every 10 lines, starting at 1. */
export function levelFromLines(linesCleared: number): number {
  return Math.floor(Math.max(0, linesCleared) / 10) + 1;
}

/**
 * Soft-drop / gravity tick interval (ms) by level.
 * Level 1 ≈ classic leisurely pace; higher levels get snappier.
 * Blitz treats effective level ~+4 and floors a bit harder.
 */
export function fallMsForLevel(level: number, blitz = false): number {
  const lv = Math.max(1, level) + (blitz ? 4 : 0);
  const floor = blitz ? 50 : 70;
  return Math.max(floor, Math.round(720 - (lv - 1) * 48));
}

/** Display speed 1–20 for the HUD (maps from fall interval). */
export function speedFromLevel(level: number): number {
  return Math.min(20, Math.max(1, level));
}
