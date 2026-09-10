import { describe, expect, it } from 'vitest';
import { createBoard, createBlock, resetBlockIds } from '../board';
import { hasAnyValidMove } from '../gameOver';
import { pieceFromDefId, resetPieceIds } from '../generator';

describe('game over', () => {
  it('continues when any piece fits', () => {
    resetBlockIds();
    resetPieceIds();
    const board = createBoard(8);
    // Leave a 2×2 hole for O
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (!((r === 6 || r === 7) && (c === 6 || c === 7))) board[r][c] = createBlock(0);
      }
    }
    const pieces = [
      pieceFromDefId('I'),
      pieceFromDefId('T'),
      pieceFromDefId('O'),
    ];
    expect(hasAnyValidMove(board, pieces)).toBe(true);
  });

  it('ends when none of the three pieces fit', () => {
    resetBlockIds();
    resetPieceIds();
    const board = createBoard(8);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        board[r][c] = createBlock(0);
      }
    }
    const pieces = [
      pieceFromDefId('I'),
      pieceFromDefId('O'),
      pieceFromDefId('T'),
    ];
    expect(hasAnyValidMove(board, pieces)).toBe(false);
  });

  it('checks all three pieces', () => {
    resetBlockIds();
    resetPieceIds();
    const board = createBoard(8);
    // Only a 2×2 hole — O fits, I/T do not
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (!((r === 0 || r === 1) && (c === 0 || c === 1))) board[r][c] = createBlock(0);
      }
    }
    const pieces = [
      pieceFromDefId('I'),
      pieceFromDefId('T'),
      pieceFromDefId('O'),
    ];
    expect(hasAnyValidMove(board, pieces)).toBe(true);
  });
});
