import { describe, expect, it } from 'vitest';
import { createBoard, createBlock, resetBlockIds } from '../board';
import {
  canSpawnPiece,
  findSpawnOrigin,
  ghostLandingCells,
  hardDropOrigin,
  tryFallStep,
  trySlide,
  type ActivePiece,
} from '../drop';
import { getPieceDef } from '../pieces';

/** Single-cell stub for spawn/fall unit tests (not in the live bag). */
const DOT: Array<[number, number]> = [[0, 0]];

describe('auto-drop spawn/fall', () => {
  it('spawns on the edge opposite gravity', () => {
    resetBlockIds();
    const board = createBoard(8);

    const down = findSpawnOrigin(board, DOT, 'down');
    expect(down).toEqual([0, 3]);

    const up = findSpawnOrigin(board, DOT, 'up');
    expect(up).toEqual([7, 3]);
  });

  it('falls toward gravity and slides on the perpendicular axis', () => {
    resetBlockIds();
    const board = createBoard(8);
    const active: ActivePiece = {
      instanceId: 'x',
      defId: 'dot',
      cells: DOT,
      tint: 0,
      originRow: 0,
      originCol: 3,
      fallDir: 'down',
    };

    expect(tryFallStep(board, active)).toEqual({ originRow: 1, originCol: 3 });
    expect(trySlide(board, active, 1)).toEqual({ originRow: 0, originCol: 4 });
    expect(trySlide(board, active, -1)).toEqual({ originRow: 0, originCol: 2 });

    const landed = hardDropOrigin(board, active);
    expect(landed).toEqual({ originRow: 7, originCol: 3 });
  });

  it('cannot spawn when the entry edge is blocked', () => {
    resetBlockIds();
    const board = createBoard(8);
    for (let c = 0; c < 8; c++) board[0][c] = createBlock(0);
    expect(canSpawnPiece(board, DOT, 'down')).toBe(false);
    expect(findSpawnOrigin(board, DOT, 'down')).toBeNull();
  });

  it('hard drop stops above occupied cells', () => {
    resetBlockIds();
    const board = createBoard(8);
    board[5][3] = createBlock(0);
    const active: ActivePiece = {
      instanceId: 'x',
      defId: 'dot',
      cells: DOT,
      tint: 0,
      originRow: 0,
      originCol: 3,
      fallDir: 'down',
    };
    expect(hardDropOrigin(board, active)).toEqual({ originRow: 4, originCol: 3 });
  });

  it('ghostLandingCells shows lock position under gravity', () => {
    resetBlockIds();
    const board = createBoard(8);
    board[5][3] = createBlock(0);
    const active: ActivePiece = {
      instanceId: 'x',
      defId: 'O',
      cells: getPieceDef('O').cells,
      tint: 1,
      originRow: 0,
      originCol: 2,
      fallDir: 'down',
    };
    // O is 2×2 at col 2–3; obstacle at (5,3) → lands with bottom on row 4
    expect(ghostLandingCells(board, active)).toEqual([
      { row: 3, col: 2 },
      { row: 3, col: 3 },
      { row: 4, col: 2 },
      { row: 4, col: 3 },
    ]);

    const landed: ActivePiece = { ...active, originRow: 3, originCol: 2 };
    expect(ghostLandingCells(board, landed)).toBeNull();
  });
});
