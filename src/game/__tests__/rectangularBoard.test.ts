import { describe, expect, it } from 'vitest';
import {
  boardCols,
  boardRows,
  createBoardForPreset,
  createBlock,
  dimsForPreset,
  findClearableLines,
  findCompletedLines,
  flipGravity,
  pickRandomGravity,
  resetBlockIds,
} from '../index';

describe('portrait board dims', () => {
  it('classic is always 14×8', () => {
    expect(dimsForPreset('classic')).toEqual({ rows: 14, cols: 8 });
    const board = createBoardForPreset('classic');
    expect(boardRows(board)).toBe(14);
    expect(boardCols(board)).toBe(8);
  });

  it('quick / pro stay portrait', () => {
    expect(dimsForPreset('quick')).toEqual({ rows: 10, cols: 6 });
    expect(dimsForPreset('pro')).toEqual({ rows: 16, cols: 10 });
  });
});

describe('vertical gravity flip', () => {
  it('flipGravity toggles down ↔ up', () => {
    expect(flipGravity('down')).toBe('up');
    expect(flipGravity('up')).toBe('down');
  });

  it('pickRandomGravity with exclude always flips', () => {
    expect(pickRandomGravity('down')).toBe('up');
    expect(pickRandomGravity('up')).toBe('down');
  });
});

describe('portrait clears', () => {
  it('full 8-cell row clears under down or up', () => {
    resetBlockIds();
    const board = createBoardForPreset('classic');
    for (let c = 0; c < 8; c++) board[10][c] = createBlock(0);
    expect(findClearableLines(board, 'down').rows).toEqual([10]);
    expect(findClearableLines(board, 'up').rows).toEqual([10]);
    expect(findClearableLines(board, 'down').cols).toEqual([]);
  });

  it('incomplete rows do not clear', () => {
    resetBlockIds();
    const board = createBoardForPreset('classic');
    for (let c = 0; c < 7; c++) board[10][c] = createBlock(0);
    expect(findCompletedLines(board).rows).toEqual([]);
  });
});
