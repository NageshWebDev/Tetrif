import { describe, expect, it } from 'vitest';
import { createBoard, createBlock, resetBlockIds } from '../board';
import { canPlacePiece, pickRandomPlacement, placePiece } from '../placement';
import { getPieceDef } from '../pieces';

describe('placement', () => {
  it('rejects out of bounds', () => {
    const board = createBoard(8);
    const tetra = getPieceDef('I').cells;
    expect(canPlacePiece(board, tetra, 0, 5)).toBe(false);
    expect(canPlacePiece(board, tetra, 0, 4)).toBe(true);
  });

  it('rejects overlap', () => {
    resetBlockIds();
    const board = createBoard(8);
    board[0][1] = createBlock(0);
    const o = getPieceDef('O').cells;
    expect(canPlacePiece(board, o, 0, 0)).toBe(false);
    expect(canPlacePiece(board, o, 0, 2)).toBe(true);
  });

  it('places different shapes', () => {
    resetBlockIds();
    let board = createBoard(8);
    const t = getPieceDef('T').cells;
    expect(canPlacePiece(board, t, 0, 0)).toBe(true);
    board = placePiece(board, t, 0, 0, 1);
    expect(board[0][1]).not.toBeNull();
    expect(board[1][0]).not.toBeNull();
    expect(board[1][1]).not.toBeNull();
    expect(board[1][2]).not.toBeNull();
    expect(board[0][0]).toBeNull();
  });

  it('pickRandomPlacement returns a valid spot', () => {
    const board = createBoard(8);
    const o = getPieceDef('O').cells;
    const spot = pickRandomPlacement(board, o, () => 0.5);
    expect(spot).not.toBeNull();
    expect(canPlacePiece(board, o, spot![0], spot![1])).toBe(true);
  });

  it('pickRandomPlacement returns null when none fit', () => {
    resetBlockIds();
    const board = createBoard(8);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) board[r][c] = createBlock(0);
    }
    expect(pickRandomPlacement(board, getPieceDef('O').cells)).toBeNull();
  });

  it('pickRandomPlacement is stable with seeded rng', () => {
    const board = createBoard(8);
    const cells = getPieceDef('I').cells;
    const a = pickRandomPlacement(board, cells, () => 0.1);
    const b = pickRandomPlacement(board, cells, () => 0.1);
    expect(a).toEqual(b);
  });
});
