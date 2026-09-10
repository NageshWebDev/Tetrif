import { describe, expect, it } from 'vitest';
import { createBoard, createBlock, resetBlockIds } from '../board';
import { clearCompletedLines, countLines, findCompletedLines } from '../clearing';
import type { Board } from '../types';

function fullRow(board: Board, r: number) {
  for (let c = 0; c < board.length; c++) board[r][c] = createBlock(0);
}

function fullCol(board: Board, c: number) {
  for (let r = 0; r < board.length; r++) board[r][c] = createBlock(0);
}

describe('line clearing', () => {
  it('clears a full row', () => {
    resetBlockIds();
    const board = createBoard(8);
    fullRow(board, 3);
    const lines = findCompletedLines(board);
    expect(lines.rows).toEqual([3]);
    expect(lines.cols).toEqual([]);
    const cleared = clearCompletedLines(board, lines);
    expect(cleared[3].every((c) => c === null)).toBe(true);
  });

  it('clears a full column', () => {
    resetBlockIds();
    const board = createBoard(8);
    fullCol(board, 2);
    const lines = findCompletedLines(board);
    expect(lines.cols).toEqual([2]);
    const cleared = clearCompletedLines(board, lines);
    expect(cleared.every((row) => row[2] === null)).toBe(true);
  });

  it('clears multiple lines at once', () => {
    resetBlockIds();
    const board = createBoard(8);
    fullRow(board, 0);
    fullRow(board, 7);
    fullCol(board, 4);
    const lines = findCompletedLines(board);
    expect(countLines(lines)).toBe(3);
  });

  it('removes intersection cells once', () => {
    resetBlockIds();
    const board = createBoard(8);
    fullRow(board, 1);
    fullCol(board, 1);
    const beforeId = board[1][1]!.id;
    const cleared = clearCompletedLines(board);
    expect(cleared[1][1]).toBeNull();
    // all of row 1 and col 1 gone
    expect(cleared[1].every((c) => c === null)).toBe(true);
    expect(cleared.every((row) => row[1] === null)).toBe(true);
    expect(beforeId).toBeTruthy();
  });
});
