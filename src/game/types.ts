/** @deprecated Prefer board presets (classic 8×14). Kept for legacy imports. */
export const BOARD_SIZE = 8;

/**
 * @deprecated Square grid sizes — replaced by rectangular board presets.
 * Kept so older tests/imports compile during migration.
 */
export const GRID_SIZES = [8, 10, 12, 16] as const;
export type GridSize = (typeof GRID_SIZES)[number];
/** @deprecated Use DEFAULT_BOARD_PRESET */
export const DEFAULT_GRID_SIZE: GridSize = 8;

export function isGridSize(n: number): n is GridSize {
  return (GRID_SIZES as readonly number[]).includes(n);
}

export type GravityDirection = 'up' | 'down';

export type GamePhase =
  | 'placing'
  | 'animatingGravity'
  | 'flipping'
  | 'clearing'
  | 'gameOver'
  | 'paused'
  | 'resuming';

export type Block = {
  id: string;
  /** Visual palette index 0–6 */
  tint: number;
};

export type Cell = Block | null;

export type Board = Cell[][];

/** Relative cell offsets for a piece shape (row, col) from origin. */
export type ShapeCells = ReadonlyArray<readonly [number, number]>;

export type PieceDef = {
  id: string;
  name: string;
  cells: ShapeCells;
  /** Relative spawn weight — higher = more common */
  weight: number;
};

export type TrayPiece = {
  instanceId: string;
  defId: string;
  cells: ShapeCells;
  tint: number;
};

export type CompletedLines = {
  rows: number[];
  cols: number[];
};

export type CascadeStep = {
  boardAfterGravity: Board;
  lines: CompletedLines;
  boardAfterClear: Board;
  linesCleared: number;
};

export type CascadeResult = {
  board: Board;
  steps: CascadeStep[];
  totalLines: number;
  cascadeCount: number;
  scoreDelta: number;
  /** True if a crush-death line formed for this gravity axis. */
  crushed: boolean;
};

export type ScoreConfig = {
  /** Base points for a single line at level 1 (scaled × level). */
  pointsPerLine: number;
  /** Multiplier for cascade depth (1-indexed): depth 1 → ×1, depth 2 → ×2 */
  cascadeMultiplierBase: number;
};

export type DebugStats = {
  turns: number;
  gravityHistory: GravityDirection[];
  consecutiveSameGravity: number;
  totalLinesCleared: number;
  totalCascades: number;
  occupancySamples: number[];
};
