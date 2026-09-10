import type { ScoreConfig } from './types';

export const DEFAULT_SCORE_CONFIG: ScoreConfig = {
  /** Points for one cleared line/column at level 1. */
  pointsPerLine: 100,
  cascadeMultiplierBase: 1,
};

/**
 * Score for clearing `lineCount` lines at cascade depth `cascadeIndex` (0-based).
 * Per-line value scales with level: L1→100, L2→200, L3→300, …
 * Cascade multiplier: first clear ×1, second cascade ×2, etc.
 */
export function calculateScore(
  lineCount: number,
  cascadeIndex: number,
  level = 1,
  config: ScoreConfig = DEFAULT_SCORE_CONFIG,
): number {
  if (lineCount <= 0) return 0;
  const lv = Math.max(1, Math.floor(level));
  const perLine = config.pointsPerLine * lv;
  const mult = (cascadeIndex + 1) * config.cascadeMultiplierBase;
  return perLine * lineCount * mult;
}
