import { describe, expect, it } from 'vitest';
import {
  addBombCharge,
  BOMB_MAX,
  bombAtGravityBoundary,
  bombHardDropOrigin,
  createBombOrb,
  explodeAt,
  isBombReady,
  tryBombFallStep,
  tryBombSlide,
} from '../bomb';
import { applyGravity } from '../gravity';
import { createBoard, createBlock, countOccupied } from '../board';
import { findClearableLines, clearCompletedLines, countLines } from '../clearing';

describe('bomb charge', () => {
  it('1 line → +1', () => {
    expect(addBombCharge(0, 1)).toBe(1);
  });

  it('multiple lines add correctly', () => {
    expect(addBombCharge(3, 2)).toBe(5);
    expect(addBombCharge(0, 3)).toBe(3);
  });

  it('cascade-style sequential adds accumulate', () => {
    let c = 0;
    c = addBombCharge(c, 2);
    c = addBombCharge(c, 1);
    expect(c).toBe(3);
  });

  it('clamps at 10 with no overflow', () => {
    expect(addBombCharge(9, 4)).toBe(BOMB_MAX);
    expect(addBombCharge(10, 5)).toBe(BOMB_MAX);
    expect(isBombReady(10)).toBe(true);
    expect(isBombReady(9)).toBe(false);
  });
});

describe('bomb orb movement', () => {
  it('spawns on the gravity-opposite edge', () => {
    const board = createBoard(8);
    const down = createBombOrb(board, 'down');
    expect(down.row).toBe(0);
    const up = createBombOrb(board, 'up');
    expect(up.row).toBe(boardRowsSafe(board) - 1);
  });

  it('phases through occupied cells when falling', () => {
    const board = createBoard(8);
    board[1][3] = createBlock(0);
    board[2][3] = createBlock(0);
    const orb = { row: 0, col: 3, fallDir: 'down' as const, atBoundary: false };
    const step = tryBombFallStep(board, orb);
    expect(step).toEqual({ row: 1, col: 3 });
  });

  it('slides horizontally within bounds', () => {
    const board = createBoard(8);
    const orb = { row: 2, col: 3, fallDir: 'down' as const, atBoundary: false };
    expect(tryBombSlide(board, orb, 1)?.col).toBe(4);
    expect(tryBombSlide(board, { ...orb, atBoundary: true }, 1)).toBeNull();
  });

  it('hard drop lands on gravity boundary', () => {
    const board = createBoard(8);
    const orb = { row: 1, col: 2, fallDir: 'down' as const, atBoundary: false };
    expect(bombHardDropOrigin(board, orb).row).toBe(boardRowsSafe(board) - 1);
    expect(bombAtGravityBoundary(board, boardRowsSafe(board) - 1, 'down')).toBe(true);
  });
});

function boardRowsSafe(board: ReturnType<typeof createBoard>): number {
  return board.length;
}

describe('explodeAt', () => {
  it('clears a full 3×3 in the center', () => {
    const board = createBoard(8);
    for (let r = 2; r <= 4; r++) {
      for (let c = 2; c <= 4; c++) {
        board[r][c] = createBlock(0);
      }
    }
    board[0][0] = createBlock(1);
    const { board: next, clearedCells } = explodeAt(board, 3, 3);
    expect(clearedCells).toHaveLength(9);
    expect(countOccupied(next)).toBe(1);
    expect(next[0][0]).not.toBeNull();
  });

  it('clips at board edges', () => {
    const board = createBoard(8);
    board[0][0] = createBlock(0);
    board[0][1] = createBlock(0);
    board[1][0] = createBlock(0);
    board[1][1] = createBlock(0);
    board[2][2] = createBlock(1);
    const { board: next, clearedCells } = explodeAt(board, 0, 0);
    expect(clearedCells).toHaveLength(4);
    expect(next[0][0]).toBeNull();
    expect(next[2][2]).not.toBeNull();
  });

  it('clips at corners without OOB', () => {
    const board = createBoard(8);
    board[7][7] = createBlock(0);
    board[7][6] = createBlock(0);
    board[6][7] = createBlock(0);
    const { clearedCells } = explodeAt(board, 7, 7);
    expect(clearedCells).toHaveLength(3);
  });

  it('explosion itself does not create line-clear charge (caller responsibility)', () => {
    const board = createBoard(8);
    for (let c = 0; c < 8; c++) board[3][c] = createBlock(0);
    const before = countOccupied(board);
    const { board: next } = explodeAt(board, 3, 3);
    expect(countOccupied(next)).toBeLessThan(before);
    expect(countLines(findClearableLines(next, 'down'))).toBe(0);
  });

  it('occurs before gravity: explode then pack can form clears that charge', () => {
    const setup = createBoard(8);
    for (let c = 0; c < 8; c++) setup[6][c] = createBlock(0);
    setup[3][2] = createBlock(0);
    setup[3][3] = createBlock(0);
    setup[3][4] = createBlock(0);
    const { board: afterBoom } = explodeAt(setup, 6, 3);
    expect(afterBoom[3][2]).not.toBeNull();
    expect(afterBoom[6][2]).toBeNull();
    expect(afterBoom[6][3]).toBeNull();
    expect(afterBoom[6][4]).toBeNull();
    const afterGrav = applyGravity(afterBoom, 'down');
    expect(afterGrav[7].every((cell) => cell != null)).toBe(true);
    const lines = findClearableLines(afterGrav, 'down');
    const n = countLines(lines);
    expect(n).toBe(1);
    expect(addBombCharge(0, n)).toBe(1);
    const cleared = clearCompletedLines(afterGrav, lines);
    expect(cleared[7].every((cell) => cell == null)).toBe(true);
  });
});
