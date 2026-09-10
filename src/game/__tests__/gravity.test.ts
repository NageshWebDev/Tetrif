import { describe, expect, it } from 'vitest';
import { applyGravity } from '../gravity';
import { createBoard, createBlock, resetBlockIds } from '../board';
import type { Board } from '../types';

function fill(pattern: string[]): Board {
  resetBlockIds();
  const board = createBoard(pattern.length, pattern[0].length);
  for (let r = 0; r < pattern.length; r++) {
    for (let c = 0; c < pattern[r].length; c++) {
      if (pattern[r][c] === '1' || pattern[r][c] === '■') {
        board[r][c] = createBlock(0);
      }
    }
  }
  return board;
}

function mask(board: Board): string[] {
  return board.map((row) => row.map((c) => (c ? '1' : '0')).join(''));
}

describe('applyGravity', () => {
  it('packs down', () => {
    const board = fill([
      '10000000',
      '10000000',
      '00000000',
      '00000000',
      '00000000',
      '00000000',
      '00000000',
      '00000000',
    ]);
    const after = applyGravity(board, 'down');
    expect(mask(after).map((r) => r[0]).join('')).toBe('00000011');
  });

  it('packs up', () => {
    const board = fill([
      '00000000',
      '00000000',
      '00000000',
      '00000000',
      '00000000',
      '00000000',
      '10000000',
      '10000000',
    ]);
    const after = applyGravity(board, 'up');
    expect(mask(after).map((r) => r[0]).join('')).toBe('11000000');
  });

  it('is deterministic', () => {
    const board = fill(['10100100', '01010010', '00101001']);
    const a = applyGravity(board, 'down');
    const b = applyGravity(board, 'down');
    expect(mask(a)).toEqual(mask(b));
  });
});
