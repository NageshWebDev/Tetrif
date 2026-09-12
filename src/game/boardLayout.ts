import type { BoardPresetId } from './boardPreset';
import { BOARD_PRESETS, dimsForGravity } from './boardPreset';
import type { GravityDirection } from './types';

/**
 * Reference cell for Classic (14 rows). Other presets scale cell size so the
 * outer board height always matches PANEL_HEIGHT_PX (side rails stay equal).
 */
export const REF_CELL = 22;
export const BOARD_GAP = 2;
export const BOARD_PAD = 10;

/** Classic long side — defines the shared panel/board height. */
const PANEL_ROWS = BOARD_PRESETS.classic.longSide;

/** Fixed outer height for board + left/right rails across Quick / Classic / Pro. */
export const PANEL_HEIGHT_PX =
  BOARD_PAD * 2 + PANEL_ROWS * REF_CELL + (PANEL_ROWS - 1) * BOARD_GAP;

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

/** Cell size so `rows` fill PANEL_HEIGHT_PX exactly (square cells). */
export function cellSizeForRows(rows: number): number {
  const r = Math.max(1, Math.floor(rows));
  return (PANEL_HEIGHT_PX - BOARD_PAD * 2 - (r - 1) * BOARD_GAP) / r;
}

/** Layout for independent row/col counts with square cells scaled to panel height. */
export function boardLayout(rows: number, cols?: number): BoardLayout {
  const r = rows;
  const c = cols ?? rows;
  const gap = BOARD_GAP;
  const pad = BOARD_PAD;
  const cell = cellSizeForRows(r);
  const widthPx = pad * 2 + c * cell + (c - 1) * gap;
  const heightPx = PANEL_HEIGHT_PX;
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

/** Outer board/panel height — constant for every preset. */
export function boardPxForPreset(_presetId: BoardPresetId): number {
  return PANEL_HEIGHT_PX;
}

/** @deprecated Prefer boardPxForPreset */
export function boardPxForGrid(size: number): number {
  return boardLayout(size, size).sizePx;
}
