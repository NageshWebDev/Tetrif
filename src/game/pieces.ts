import type { PieceDef, ShapeCells } from './types';

const s = (cells: ShapeCells, id: string, name: string, weight: number): PieceDef => ({
  id,
  name,
  cells,
  weight,
});

/**
 * Classic 7 tetrominoes (4 cells) plus a small L tromino (3 cells).
 * Spawn orientations are fixed; players rotate in play.
 */
export const PIECE_DEFS: readonly PieceDef[] = [
  s(
    [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
    ],
    'I',
    'I',
    10,
  ),
  s(
    [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
    'O',
    'O',
    10,
  ),
  s(
    [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, 2],
    ],
    'T',
    'T',
    10,
  ),
  s(
    [
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 1],
    ],
    'S',
    'S',
    10,
  ),
  s(
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 2],
    ],
    'Z',
    'Z',
    10,
  ),
  s(
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 2],
    ],
    'L',
    'L',
    10,
  ),
  s(
    [
      [0, 2],
      [1, 0],
      [1, 1],
      [1, 2],
    ],
    'J',
    'J',
    10,
  ),
  /** Small L tromino — rarer so classic tetrominoes stay the main feel. */
  s(
    [
      [0, 0],
      [1, 0],
      [1, 1],
    ],
    'L3',
    'L3',
    5,
  ),
];

/** Preview / spawn bounding box shared by every tetromino (4×4). */
export const PIECE_PREVIEW_SPAN = 4;

export function getPieceDef(id: string): PieceDef {
  const def = PIECE_DEFS.find((p) => p.id === id);
  if (!def) throw new Error(`Unknown piece: ${id}`);
  return def;
}

export function pieceBounds(cells: ShapeCells): { rows: number; cols: number } {
  let maxR = 0;
  let maxC = 0;
  for (const [r, c] of cells) {
    maxR = Math.max(maxR, r);
    maxC = Math.max(maxC, c);
  }
  return { rows: maxR + 1, cols: maxC + 1 };
}
