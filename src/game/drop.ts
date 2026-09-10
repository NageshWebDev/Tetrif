import { boardCols, boardRows } from './board';
import { canPlacePiece, findValidPlacements } from './placement';
import type { Board, GravityDirection, ShapeCells } from './types';

export type ActivePiece = {
  instanceId: string;
  defId: string;
  cells: ShapeCells;
  tint: number;
  originRow: number;
  originCol: number;
  fallDir: GravityDirection;
};

export function fallDelta(dir: GravityDirection): readonly [number, number] {
  switch (dir) {
    case 'up':
      return [-1, 0];
    case 'down':
      return [1, 0];
  }
}

/** Perpendicular slide: negative = left, positive = right (screen horizontal). */
export function slideDelta(
  fallDir: GravityDirection,
  sign: -1 | 1,
): readonly [number, number] {
  void fallDir;
  return [0, sign];
}

export function pieceExtent(
  cells: ShapeCells,
  originRow: number,
  originCol: number,
): { minR: number; maxR: number; minC: number; maxC: number } {
  let minR = Infinity;
  let maxR = -Infinity;
  let minC = Infinity;
  let maxC = -Infinity;
  for (const [dr, dc] of cells) {
    const r = originRow + dr;
    const c = originCol + dc;
    minR = Math.min(minR, r);
    maxR = Math.max(maxR, r);
    minC = Math.min(minC, c);
    maxC = Math.max(maxC, c);
  }
  return { minR, maxR, minC, maxC };
}

/** Distance of the piece's leading edge from the spawn edge (0 = on edge). */
export function spawnDepth(
  cells: ShapeCells,
  originRow: number,
  originCol: number,
  fallDir: GravityDirection,
  rows: number,
  _cols?: number,
): number {
  const ext = pieceExtent(cells, originRow, originCol);
  switch (fallDir) {
    case 'down':
      return ext.minR;
    case 'up':
      return rows - 1 - ext.maxR;
  }
}

/**
 * Spawn on the edge opposite to gravity (piece falls toward `fallDir`).
 * Centered horizontally across columns.
 */
export function findSpawnOrigin(
  board: Board,
  cells: ShapeCells,
  fallDir: GravityDirection,
): [number, number] | null {
  const rows = boardRows(board);
  const cols = boardCols(board);
  const spots = findValidPlacements(board, cells);
  const edge: Array<{ r: number; c: number; centerDist: number }> = [];
  const centerAlong = (cols - 1) / 2;

  for (const [r, c] of spots) {
    if (spawnDepth(cells, r, c, fallDir, rows, cols) !== 0) continue;
    const ext = pieceExtent(cells, r, c);
    const mid = (ext.minC + ext.maxC) / 2;
    edge.push({ r, c, centerDist: Math.abs(mid - centerAlong) });
  }

  if (edge.length === 0) return null;
  edge.sort((a, b) => a.centerDist - b.centerDist || a.r - b.r || a.c - b.c);
  return [edge[0].r, edge[0].c];
}

export function canSpawnPiece(
  board: Board,
  cells: ShapeCells,
  fallDir: GravityDirection,
): boolean {
  return findSpawnOrigin(board, cells, fallDir) !== null;
}

export function canSpawnAny(
  board: Board,
  pieces: ReadonlyArray<{ cells: ShapeCells }>,
  fallDir: GravityDirection,
): boolean {
  return pieces.some((p) => canSpawnPiece(board, p.cells, fallDir));
}

export function tryFallStep(
  board: Board,
  active: ActivePiece,
): { originRow: number; originCol: number } | null {
  const [dr, dc] = fallDelta(active.fallDir);
  const originRow = active.originRow + dr;
  const originCol = active.originCol + dc;
  if (!canPlacePiece(board, active.cells, originRow, originCol)) return null;
  return { originRow, originCol };
}

export function trySlide(
  board: Board,
  active: ActivePiece,
  sign: -1 | 1,
): { originRow: number; originCol: number } | null {
  const [dr, dc] = slideDelta(active.fallDir, sign);
  const originRow = active.originRow + dr;
  const originCol = active.originCol + dc;
  if (!canPlacePiece(board, active.cells, originRow, originCol)) return null;
  return { originRow, originCol };
}

export function hardDropOrigin(
  board: Board,
  active: ActivePiece,
): { originRow: number; originCol: number } {
  let originRow = active.originRow;
  let originCol = active.originCol;
  while (true) {
    const next = tryFallStep(board, { ...active, originRow, originCol });
    if (!next) return { originRow, originCol };
    originRow = next.originRow;
    originCol = next.originCol;
  }
}

/** Absolute cells where the active piece would lock under current fall gravity. */
export function ghostLandingCells(
  board: Board,
  active: ActivePiece,
): Array<{ row: number; col: number }> | null {
  const land = hardDropOrigin(board, active);
  if (land.originRow === active.originRow && land.originCol === active.originCol) {
    return null;
  }
  return active.cells.map(([dr, dc]) => ({
    row: land.originRow + dr,
    col: land.originCol + dc,
  }));
}

export function fallDirectionOrDefault(
  gravity: GravityDirection | null | undefined,
): GravityDirection {
  return gravity === 'up' ? 'up' : 'down';
}

/** Flip vertical gravity. A gravity-change event always flips. */
export function flipGravity(dir: GravityDirection): GravityDirection {
  return dir === 'down' ? 'up' : 'down';
}

/**
 * Next gravity for the schedule. Always the opposite of `exclude` when provided
 * (gravity-change = flip). Without exclude, picks randomly.
 */
export function pickRandomGravity(
  exclude?: GravityDirection | null,
  rng: () => number = Math.random,
): GravityDirection {
  if (exclude === 'up' || exclude === 'down') return flipGravity(exclude);
  return rng() < 0.5 ? 'down' : 'up';
}
