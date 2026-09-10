import { describe, expect, it } from 'vitest';
import { createBoard, createBlock, resetBlockIds } from '../board';
import {
  findClearableLines,
  findCompletedLines,
  hasCrushDeath,
} from '../clearing';
import { resolveCascadesFromBoard } from '../cascades';
import { calculateScore } from '../scoring';
import type { Board } from '../types';

function fullRow(board: Board, r: number) {
  for (let c = 0; c < board[0].length; c++) board[r][c] = createBlock(0);
}

function fullCol(board: Board, c: number) {
  for (let r = 0; r < board.length; r++) board[r][c] = createBlock(0);
}

describe('cascades', () => {
  it('runs sequential cascade clear → gravity → clear', () => {
    resetBlockIds();
    const wave = createBoard(8);
    for (let c = 0; c < 8; c++) {
      wave[7][c] = createBlock(0);
      wave[c % 6][c] = createBlock(0);
    }

    const cascaded = resolveCascadesFromBoard(wave, 'down');
    expect(cascaded.crushed).toBe(false);
    expect(cascaded.cascadeCount).toBe(2);
    expect(cascaded.totalLines).toBe(2);
    expect(cascaded.scoreDelta).toBe(calculateScore(1, 0) + calculateScore(1, 1));
    expect(cascaded.board.every((row) => row.every((cell) => cell === null))).toBe(true);
  });

  it('down gravity: full column crushes; full row clears', () => {
    resetBlockIds();
    const crushBoard = createBoard(8);
    fullCol(crushBoard, 3);
    const crushed = resolveCascadesFromBoard(crushBoard, 'down');
    expect(crushed.crushed).toBe(true);
    expect(crushed.totalLines).toBe(0);
    expect(findCompletedLines(crushed.board).cols).toEqual([3]);

    resetBlockIds();
    const clearBoard = createBoard(8);
    fullRow(clearBoard, 7);
    const cleared = resolveCascadesFromBoard(clearBoard, 'down');
    expect(cleared.crushed).toBe(false);
    expect(cleared.totalLines).toBe(1);
    expect(cleared.board.every((row) => row.every((c) => c === null))).toBe(true);
  });

  it('up gravity packs then clears full rows', () => {
    resetBlockIds();
    const board = createBoard(8);
    fullRow(board, 7);
    const cleared = resolveCascadesFromBoard(board, 'up');
    expect(cleared.crushed).toBe(false);
    expect(cleared.totalLines).toBe(1);
  });

  it('scores with level and cascade multiplier', () => {
    expect(calculateScore(1, 0, 1)).toBe(100);
    expect(calculateScore(1, 0, 2)).toBe(200);
    expect(calculateScore(1, 0, 3)).toBe(300);
    expect(calculateScore(2, 0, 1)).toBe(200);
    expect(calculateScore(2, 0, 2)).toBe(400);
    expect(calculateScore(1, 1, 1)).toBe(200);
    expect(calculateScore(2, 2, 1)).toBe(600);
  });
});

describe('crush helpers', () => {
  it('hasCrushDeath is a full column under vertical gravity', () => {
    resetBlockIds();
    const withRow = createBoard(8);
    fullRow(withRow, 2);
    expect(hasCrushDeath(withRow, 'up')).toBe(false);
    expect(hasCrushDeath(withRow, 'down')).toBe(false);

    const withCol = createBoard(8);
    fullCol(withCol, 5);
    expect(hasCrushDeath(withCol, 'up')).toBe(true);
    expect(hasCrushDeath(withCol, 'down')).toBe(true);
  });

  it('findClearableLines clears rows only', () => {
    resetBlockIds();
    const board = createBoard(8);
    fullRow(board, 1);
    fullCol(board, 1);
    expect(findClearableLines(board, 'down')).toEqual({ rows: [1], cols: [] });
    expect(findClearableLines(board, 'up')).toEqual({ rows: [1], cols: [] });
  });
});
