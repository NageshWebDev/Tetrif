import { boardCols, boardRows, cloneBoard } from './board';
import type { Board, GravityDirection } from './types';

export const BOMB_MAX = 10;
/** Time at gravity-edge before auto-detonate (ms). */
export const BOMB_BOUNDARY_MS = 900;

export type ExplodeResult = {
  board: Board;
  clearedCells: Array<{ row: number; col: number }>;
};

export type BombOrb = {
  row: number;
  col: number;
  fallDir: GravityDirection;
  /** True once the orb rests on the gravity-side boundary. */
  atBoundary: boolean;
};

/** Add cleared lines to charge, clamped at BOMB_MAX (no overflow). */
export function addBombCharge(charge: number, lines: number): number {
  if (lines <= 0) return Math.max(0, Math.min(BOMB_MAX, charge));
  return Math.min(BOMB_MAX, Math.max(0, charge) + lines);
}

export function isBombReady(charge: number): boolean {
  return charge >= BOMB_MAX;
}

/** Clear all occupied cells in a clipped 3×3 centered on (row, col). */
export function explodeAt(board: Board, row: number, col: number): ExplodeResult {
  const next = cloneBoard(board);
  const rows = boardRows(board);
  const cols = boardCols(board);
  const clearedCells: Array<{ row: number; col: number }> = [];

  for (let r = row - 1; r <= row + 1; r++) {
    for (let c = col - 1; c <= col + 1; c++) {
      if (r < 0 || c < 0 || r >= rows || c >= cols) continue;
      if (!next[r][c]) continue;
      next[r][c] = null;
      clearedCells.push({ row: r, col: c });
    }
  }

  return { board: next, clearedCells };
}

/** Spawn column centered on the board (same as mono spawn feel). */
export function bombSpawnCol(board: Board): number {
  const cols = boardCols(board);
  return Math.floor((cols - 1) / 2);
}

export function bombSpawnRow(board: Board, fallDir: GravityDirection): number {
  const rows = boardRows(board);
  return fallDir === 'up' ? rows - 1 : 0;
}

export function createBombOrb(
  board: Board,
  fallDir: GravityDirection,
): BombOrb {
  return {
    row: bombSpawnRow(board, fallDir),
    col: bombSpawnCol(board),
    fallDir,
    atBoundary: false,
  };
}

export function bombAtGravityBoundary(
  board: Board,
  row: number,
  fallDir: GravityDirection,
): boolean {
  const rows = boardRows(board);
  return fallDir === 'down' ? row >= rows - 1 : row <= 0;
}

/** Move bomb one step toward gravity; phases through occupied cells. */
export function tryBombFallStep(
  board: Board,
  orb: BombOrb,
): { row: number; col: number } | null {
  const rows = boardRows(board);
  const nextRow = orb.fallDir === 'down' ? orb.row + 1 : orb.row - 1;
  if (nextRow < 0 || nextRow >= rows) return null;
  return { row: nextRow, col: orb.col };
}

/** Slide bomb horizontally; phases through occupied cells; bounds only. */
export function tryBombSlide(
  board: Board,
  orb: BombOrb,
  sign: -1 | 1,
): { row: number; col: number } | null {
  if (orb.atBoundary) return null;
  const cols = boardCols(board);
  const nextCol = orb.col + sign;
  if (nextCol < 0 || nextCol >= cols) return null;
  return { row: orb.row, col: nextCol };
}

/** Hard-drop bomb to the gravity-side boundary (phases through everything). */
export function bombHardDropOrigin(board: Board, orb: BombOrb): { row: number; col: number } {
  const rows = boardRows(board);
  return {
    row: orb.fallDir === 'down' ? rows - 1 : 0,
    col: orb.col,
  };
}
