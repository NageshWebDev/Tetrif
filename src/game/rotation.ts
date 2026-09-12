import { canPlacePiece } from './placement';
import type { ActivePiece } from './drop';
import type { Board, ShapeCells } from './types';

export type RotateDir = 'cw' | 'ccw';

export type RotateResult = {
  cells: ShapeCells;
  originRow: number;
  originCol: number;
};

/**
 * Wall / floor kicks: try in-place first, then nudge origin so rotation
 * still works near edges and stacks (SRS-lite for normalized shapes).
 */
const KICKS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
  [0, -2],
  [0, 2],
  [-2, 0],
  [2, 0],
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
  [0, -3],
  [0, 3],
  [-3, 0],
  [3, 0],
];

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
 * Try rotation with wall kicks. Returns new cells + origin, or null.
 */
export function tryRotate(
  board: Board,
  active: ActivePiece,
  dir: RotateDir,
): RotateResult | null {
  const rotated = rotateCells(active.cells, dir);
  for (const [dRow, dCol] of KICKS) {
    const originRow = active.originRow + dRow;
    const originCol = active.originCol + dCol;
    if (canPlacePiece(board, rotated, originRow, originCol)) {
      return { cells: rotated, originRow, originCol };
    }
  }
  return null;
}
