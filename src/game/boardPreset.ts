import type { GravityDirection } from './types';

export type BoardPresetId = 'quick' | 'classic' | 'pro';

export type BoardPreset = {
  id: BoardPresetId;
  label: string;
  /** Columns (short / width). */
  shortSide: number;
  /** Rows (tall / height). */
  longSide: number;
};

export const BOARD_PRESETS: Record<BoardPresetId, BoardPreset> = {
  quick: { id: 'quick', label: 'Quick', shortSide: 6, longSide: 10 },
  classic: { id: 'classic', label: 'Classic', shortSide: 8, longSide: 14 },
  pro: { id: 'pro', label: 'Pro', shortSide: 10, longSide: 16 },
};

export const BOARD_PRESET_IDS = Object.keys(BOARD_PRESETS) as BoardPresetId[];

export const DEFAULT_BOARD_PRESET: BoardPresetId = 'classic';

export function isBoardPresetId(v: unknown): v is BoardPresetId {
  return typeof v === 'string' && v in BOARD_PRESETS;
}

export function getBoardPreset(id: BoardPresetId): BoardPreset {
  return BOARD_PRESETS[id];
}

export type BoardDims = { rows: number; cols: number };

/** Portrait board: always longSide rows × shortSide cols. Never transposes. */
export function dimsForPreset(preset: BoardPreset | BoardPresetId): BoardDims {
  const p = typeof preset === 'string' ? BOARD_PRESETS[preset] : preset;
  return { rows: p.longSide, cols: p.shortSide };
}

/** @deprecated Use dimsForPreset — gravity no longer changes board shape. */
export function dimsForGravity(
  preset: BoardPreset | BoardPresetId,
  _gravity?: GravityDirection,
): BoardDims {
  return dimsForPreset(preset);
}

/** Gravity flip visual length (ms). */
export const GRAVITY_FLIP_MS = 320;

/** Line-clear presentation length (ms) — pulse → sweep → pop. */
export const LINE_CLEAR_MS = 280;
