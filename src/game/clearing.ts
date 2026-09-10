import { boardCols, boardRows, cloneBoard } from './board';
import type { Board, CompletedLines, GravityDirection } from './types';

export function findCompletedLines(board: Board): CompletedLines {
  const rowsN = boardRows(board);
  const colsN = boardCols(board);
  const rows: number[] = [];
  const cols: number[] = [];

  for (let r = 0; r < rowsN; r++) {
    if (board[r].length === colsN && board[r].every((cell) => cell !== null)) {
      rows.push(r);
    }
  }
  for (let c = 0; c < colsN; c++) {
    let full = true;
    for (let r = 0; r < rowsN; r++) {
      if (board[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }

  return { rows, cols };
}

export function countLines(lines: CompletedLines): number {
  return lines.rows.length + lines.cols.length;
}

/**
 * Crush death: vertical gravity dies on a full column (wall along the fall axis).
 */
export function hasCrushDeath(board: Board, direction: GravityDirection): boolean {
  const { cols } = findCompletedLines(board);
  void direction;
  return cols.length > 0;
}

/**
 * Clearable lines are full horizontal rows (board is always portrait).
 */
export function findClearableLines(
  board: Board,
  _direction: GravityDirection,
): CompletedLines {
  const all = findCompletedLines(board);
  return { rows: all.rows, cols: [] };
}

/** Clear completed rows/cols. Intersection cells removed once. */
export function clearCompletedLines(board: Board, lines?: CompletedLines): Board {
  const found = lines ?? findCompletedLines(board);
  if (found.rows.length === 0 && found.cols.length === 0) return board;

  const next = cloneBoard(board);
  const rowsN = boardRows(next);
  const colsN = boardCols(next);
  const rowSet = new Set(found.rows);
  const colSet = new Set(found.cols);

  for (let r = 0; r < rowsN; r++) {
    for (let c = 0; c < colsN; c++) {
      if (rowSet.has(r) || colSet.has(c)) next[r][c] = null;
    }
  }
  return next;
}

export function cellsInCompletedLines(board: Board, lines: CompletedLines): Set<string> {
  const ids = new Set<string>();
  const rowSet = new Set(lines.rows);
  const colSet = new Set(lines.cols);
  const rowsN = boardRows(board);
  const colsN = boardCols(board);
  for (let r = 0; r < rowsN; r++) {
    for (let c = 0; c < colsN; c++) {
      const cell = board[r][c];
      if (cell && (rowSet.has(r) || colSet.has(c))) ids.add(cell.id);
    }
  }
  return ids;
}
