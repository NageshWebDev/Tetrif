import { boardCols, boardRows, cloneBoard } from './board';
import type { Board, Cell, GravityDirection } from './types';

function packLine(cells: Cell[], towardStart: boolean): Cell[] {
  const occupied = cells.filter((c) => c !== null);
  const emptyCount = cells.length - occupied.length;
  if (towardStart) {
    return [...occupied, ...Array.from({ length: emptyCount }, () => null)];
  }
  return [...Array.from({ length: emptyCount }, () => null), ...occupied];
}

/**
 * Pack occupied cells toward the given vertical edge.
 * Pieces are NOT connected — each cell slides independently.
 */
export function applyGravity(board: Board, direction: GravityDirection): Board {
  const rows = boardRows(board);
  const cols = boardCols(board);
  const next = cloneBoard(board);
  const towardStart = direction === 'up';
  for (let c = 0; c < cols; c++) {
    const col: Cell[] = [];
    for (let r = 0; r < rows; r++) col.push(next[r][c]);
    const packed = packLine(col, towardStart);
    for (let r = 0; r < rows; r++) next[r][c] = packed[r];
  }
  return next;
}

/** Map each occupied cell id → destination [row, col] after gravity. */
export function gravityDestinations(
  board: Board,
  direction: GravityDirection,
): Map<string, { row: number; col: number }> {
  const after = applyGravity(board, direction);
  const map = new Map<string, { row: number; col: number }>();
  const rows = boardRows(after);
  const cols = boardCols(after);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = after[r][c];
      if (cell) map.set(cell.id, { row: r, col: c });
    }
  }
  return map;
}

export function maxTravelDistance(board: Board, direction: GravityDirection): number {
  const dest = gravityDestinations(board, direction);
  const rows = boardRows(board);
  const cols = boardCols(board);
  let max = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = board[r][c];
      if (!cell) continue;
      const d = dest.get(cell.id);
      if (!d) continue;
      max = Math.max(max, Math.abs(d.row - r) + Math.abs(d.col - c));
    }
  }
  return max;
}
