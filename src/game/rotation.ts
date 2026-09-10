import { canPlacePiece } from './placement';
import type { ActivePiece } from './drop';
import type { Board, ShapeCells } from './types';

export type RotateDir = 'cw' | 'ccw';

/** Shift cells so min row/col are 0. */
export function normalizeCells(cells: ShapeCells): ShapeCells {
  if (cells.length === 0) return cells;
  let minR = Infinity;
  let minC = Infinity;
  for (const [r, c] of cells) {
    minR = Math.min(minR, r);
    minC = Math.min(minC, c);
  }
  return cells.map(([r, c]) => [r - minR, c - minC] as const);
}

/**
 * Rotate shape offsets 90° around origin, then normalize.
 * CW:  [r, c] → [c, -r]
 * CCW: [r, c] → [-c, r]
 */
export function rotateCells(cells: ShapeCells, dir: RotateDir): ShapeCells {
  const mapped =
    dir === 'cw'
      ? cells.map(([r, c]) => [c, -r] as const)
      : cells.map(([r, c]) => [-c, r] as const);
  return normalizeCells(mapped);
}

/**
 * Try in-place rotation. Returns new cells if valid, else null.
 */
export function tryRotate(
  board: Board,
  active: ActivePiece,
  dir: RotateDir,
): ShapeCells | null {
  const rotated = rotateCells(active.cells, dir);
  if (!canPlacePiece(board, rotated, active.originRow, active.originCol)) return null;
  return rotated;
}
