export const FLIP_MAX = 10;

/** Add cleared lines to charge, clamped at FLIP_MAX (no overflow). */
export function addFlipCharge(charge: number, lines: number): number {
  if (lines <= 0) return Math.max(0, Math.min(FLIP_MAX, charge));
  return Math.min(FLIP_MAX, Math.max(0, charge) + lines);
}

export function isFlipReady(charge: number): boolean {
  return charge >= FLIP_MAX;
}
