import { boardCols, boardRows, countOccupied } from './board';
import { BOMB_MAX } from './bomb';
import { FLIP_MAX } from './flip';
import { SLOW_MAX } from './slow';
import type { Board } from './types';

/** Points per cell on a perfect clear: gridCells × level × multiplier. */
export const PERFECT_CLEAR_POINTS_PER_CELL = 25;

export const PERFECT_CLEAR_CALLOUT = 'PERFECT CLEAR!';

export function isBoardEmpty(board: Board): boolean {
  return countOccupied(board) === 0;
}

export function perfectClearBonus(board: Board, level: number): number {
  const cells = boardRows(board) * boardCols(board);
  const lv = Math.max(1, Math.floor(level));
  return cells * lv * PERFECT_CLEAR_POINTS_PER_CELL;
}

/** Jackpot: all three power meters filled and ready. */
export function fullMeterRewards() {
  return {
    bombCharge: BOMB_MAX,
    bombReady: true,
    flipCharge: FLIP_MAX,
    flipReady: true,
    slowCharge: SLOW_MAX,
    slowReady: true,
  };
}
