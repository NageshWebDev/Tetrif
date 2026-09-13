import { describe, expect, it } from 'vitest';
import { createBoard, createBlock } from '../board';
import {
  fullMeterRewards,
  isBoardEmpty,
  perfectClearBonus,
  PERFECT_CLEAR_POINTS_PER_CELL,
} from '../perfectClear';
import { BOMB_MAX } from '../bomb';
import { FLIP_MAX } from '../flip';
import { SLOW_MAX } from '../slow';

describe('perfect clear', () => {
  it('detects empty board', () => {
    expect(isBoardEmpty(createBoard(4, 4))).toBe(true);
    const board = createBoard(4, 4);
    board[0][0] = createBlock();
    expect(isBoardEmpty(board)).toBe(false);
  });

  it('scores gridCells × level × multiplier', () => {
    const board = createBoard(14, 8);
    expect(perfectClearBonus(board, 1)).toBe(14 * 8 * 1 * PERFECT_CLEAR_POINTS_PER_CELL);
    expect(perfectClearBonus(board, 5)).toBe(14 * 8 * 5 * PERFECT_CLEAR_POINTS_PER_CELL);
  });

  it('fills all meters to ready', () => {
    const meters = fullMeterRewards();
    expect(meters.bombCharge).toBe(BOMB_MAX);
    expect(meters.flipCharge).toBe(FLIP_MAX);
    expect(meters.slowCharge).toBe(SLOW_MAX);
    expect(meters.bombReady).toBe(true);
    expect(meters.flipReady).toBe(true);
    expect(meters.slowReady).toBe(true);
  });
});
