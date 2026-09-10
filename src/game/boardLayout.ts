import type { BoardPresetId } from './boardPreset';
import { BOARD_PRESETS, dimsForGravity } from './boardPreset';
import type { GravityDirection } from './types';

/** Reference cell size — blocks stay square; board footprint changes. */
export const REF_CELL = 22;
export const BOARD_GAP = 2;
export const BOARD_PAD = 10;

/** Legacy square footprint reference (stats panel fallback). */
const FOOTPRINT_CELLS = 14;
export const REF_BOARD_PX =
  BOARD_PAD * 2 + FOOTPRINT_CELLS * REF_CELL + (FOOTPRINT_CELLS - 1) * BOARD_GAP;

export type BoardLayout = {
  rows: number;
  cols: number;
  cell: number;
  gap: number;
  pad: number;
  stride: number;
  widthPx: number;
  heightPx: number;
  /** @deprecated use widthPx — kept for square-era callers */
  size: number;
  /** @deprecated use max(widthPx, heightPx) */
  sizePx: number;
};

/** Layout for independent row/col counts with square cells. */
export function boardLayout(rows: number, cols?: number): BoardLayout {
  const r = rows;
  const c = cols ?? rows;
  const gap = BOARD_GAP;
  const pad = BOARD_PAD;
  const cell = REF_CELL;
  const widthPx = pad * 2 + c * cell + (c - 1) * gap;
  const heightPx = pad * 2 + r * cell + (r - 1) * gap;
  return {
    rows: r,
    cols: c,
    cell,
    gap,
    pad,
    stride: cell + gap,
    widthPx,
    heightPx,
    size: Math.max(r, c),
    sizePx: Math.max(widthPx, heightPx),
  };
}

export function boardLayoutForGravity(
  presetId: BoardPresetId,
  _gravity?: GravityDirection,
): BoardLayout {
  const { rows, cols } = dimsForGravity(BOARD_PRESETS[presetId]);
  return boardLayout(rows, cols);
}

/** Outer board height (vertical gravity) for panel alignment. */
export function boardPxForPreset(presetId: BoardPresetId): number {
  const p = BOARD_PRESETS[presetId];
  return boardLayout(p.longSide, p.shortSide).heightPx;
}

/** @deprecated Prefer boardPxForPreset */
export function boardPxForGrid(size: number): number {
  return boardLayout(size, size).sizePx;
}
