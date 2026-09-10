import { boardCols, boardRows, cloneBoard, createBlock } from './board';
import type { Board, ShapeCells } from './types';

export function canPlacePiece(
  board: Board,
  cells: ShapeCells,
  originRow: number,
  originCol: number,
): boolean {
  const rows = boardRows(board);
  const cols = boardCols(board);
  for (const [dr, dc] of cells) {
    const r = originRow + dr;
    const c = originCol + dc;
    if (r < 0 || c < 0 || r >= rows || c >= cols) return false;
    if (board[r][c] !== null) return false;
  }
  return true;
}

export function placePiece(
  board: Board,
  cells: ShapeCells,
  originRow: number,
  originCol: number,
  tint = 0,
): Board {
  if (!canPlacePiece(board, cells, originRow, originCol)) {
    throw new Error('Invalid placement');
  }
  const next = cloneBoard(board);
  for (const [dr, dc] of cells) {
    next[originRow + dr][originCol + dc] = createBlock(tint);
  }
  return next;
}

export function findValidPlacements(board: Board, cells: ShapeCells): Array<[number, number]> {
  const rows = boardRows(board);
  const cols = boardCols(board);
  const spots: Array<[number, number]> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (canPlacePiece(board, cells, r, c)) spots.push([r, c]);
    }
  }
  return spots;
}

/** Pick a random valid origin for `cells`, or null if none. */
export function pickRandomPlacement(
  board: Board,
  cells: ShapeCells,
  rng: () => number = Math.random,
): [number, number] | null {
  const spots = findValidPlacements(board, cells);
  if (spots.length === 0) return null;
  const idx = Math.min(spots.length - 1, Math.floor(rng() * spots.length));
  return spots[idx];
}
