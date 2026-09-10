import type { Board, Cell, GravityDirection } from './types';
import {
  DEFAULT_BOARD_PRESET,
  dimsForPreset,
  getBoardPreset,
  type BoardPresetId,
} from './boardPreset';

let blockSeq = 0;

export function resetBlockIds(): void {
  blockSeq = 0;
}

export function createBlock(tint = 0): { id: string; tint: number } {
  blockSeq += 1;
  return { id: `b${blockSeq}`, tint };
}

/**
 * Create an empty board.
 * `createBoard(n)` → n×n (tests / legacy).
 * `createBoard(rows, cols)` → rectangular.
 */
export function createBoard(rows = 14, cols?: number): Board {
  const r = rows;
  const c = cols ?? rows;
  return Array.from({ length: r }, () =>
    Array.from({ length: c }, () => null as Cell),
  );
}

/** Empty portrait board for a preset (always tall × wide). */
export function createBoardForPreset(presetId: BoardPresetId): Board {
  const { rows, cols } = dimsForPreset(getBoardPreset(presetId));
  return createBoard(rows, cols);
}

/** @deprecated Use createBoardForPreset — gravity no longer changes dimensions. */
export function createBoardForGravity(
  presetId: BoardPresetId,
  _gravity?: GravityDirection,
): Board {
  return createBoardForPreset(presetId);
}

/** Empty classic portrait board (14×8). */
export function createDefaultBoard(): Board {
  return createBoardForPreset(DEFAULT_BOARD_PRESET);
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function boardRows(board: Board): number {
  return board.length;
}

export function boardCols(board: Board): number {
  return board[0]?.length ?? 0;
}

/** Legacy helper: returns row count. Prefer boardRows / boardCols. */
export function boardSize(board: Board): number {
  return boardRows(board);
}

export function countOccupied(board: Board): number {
  let n = 0;
  for (const row of board) {
    for (const cell of row) {
      if (cell) n += 1;
    }
  }
  return n;
}

export function occupancyRatio(board: Board): number {
  const total = boardRows(board) * boardCols(board);
  return total === 0 ? 0 : countOccupied(board) / total;
}

export function boardToMatrix(board: Board): number[][] {
  return board.map((row) => row.map((cell) => (cell ? 1 : 0)));
}

export function randomFillBoard(board: Board, ratio = 0.35, tint = 0): Board {
  const next = cloneBoard(board);
  const rows = boardRows(next);
  const cols = boardCols(next);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      next[r][c] = Math.random() < ratio ? createBlock(tint) : null;
    }
  }
  return next;
}

export function setCell(board: Board, row: number, col: number, value: Cell): Board {
  const next = cloneBoard(board);
  next[row][col] = value;
  return next;
}
