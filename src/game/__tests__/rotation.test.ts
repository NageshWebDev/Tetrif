import { describe, expect, it } from 'vitest';
import { createBoard, createBlock, resetBlockIds } from '../board';
import type { ActivePiece } from '../drop';
import { getPieceDef } from '../pieces';
import { normalizeCells, rotateCells, tryRotate } from '../rotation';

function sorted(cells: ReadonlyArray<readonly [number, number]>) {
  return [...cells].map(([r, c]) => `${r},${c}`).sort();
}

describe('rotation', () => {
  it('rotates L CW and CCW with normalized offsets', () => {
    const L = getPieceDef('L').cells;
    expect(sorted(rotateCells(L, 'cw'))).toEqual(
      sorted([
        [0, 0],
        [0, 1],
        [1, 0],
        [2, 0],
      ]),
    );
    let cells = L;
    for (let i = 0; i < 4; i++) cells = rotateCells(cells, 'cw');
    expect(sorted(cells)).toEqual(sorted(L));
  });

  it('rotates small L3 tromino through a full turn', () => {
    const L3 = getPieceDef('L3').cells;
    expect(L3).toHaveLength(3);
    expect(sorted(rotateCells(L3, 'cw'))).toEqual(
      sorted([
        [0, 0],
        [0, 1],
        [1, 0],
      ]),
    );
    let cells = L3;
    for (let i = 0; i < 4; i++) cells = rotateCells(cells, 'cw');
    expect(sorted(cells)).toEqual(sorted(L3));
  });

  it('turns horizontal I into vertical', () => {
    const h = getPieceDef('I').cells;
    const cw = rotateCells(h, 'cw');
    expect(sorted(cw)).toEqual(
      sorted([
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
      ]),
    );
    expect(sorted(rotateCells(cw, 'cw'))).toEqual(sorted(h));
  });

  it('leaves O unchanged after a full turn', () => {
    const sq = getPieceDef('O').cells;
    let cells = sq;
    for (let i = 0; i < 4; i++) cells = rotateCells(cells, 'cw');
    expect(sorted(cells)).toEqual(sorted(sq));
  });

  it('normalizeCells shifts to origin', () => {
    expect(
      sorted(
        normalizeCells([
          [2, 3],
          [2, 4],
          [3, 3],
        ]),
      ),
    ).toEqual(
      sorted([
        [0, 0],
        [0, 1],
        [1, 0],
      ]),
    );
  });

  it('tryRotate succeeds in open space and fails when fully blocked', () => {
    resetBlockIds();
    const board = createBoard(8);
    const L = getPieceDef('L').cells;
    const active: ActivePiece = {
      instanceId: 't',
      defId: 'L',
      cells: L,
      tint: 0,
      originRow: 3,
      originCol: 2,
      fallDir: 'down',
    };

    const ok = tryRotate(board, active, 'cw');
    expect(ok).not.toBeNull();
    expect(sorted(ok!.cells)).toEqual(sorted(rotateCells(L, 'cw')));
    expect(ok!.originRow).toBe(3);
    expect(ok!.originCol).toBe(2);

    // Fill the whole board so no kick can land.
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        board[r][c] = createBlock(0);
      }
    }
    expect(tryRotate(board, active, 'cw')).toBeNull();
  });

  it('tryRotate wall-kicks I against the left edge', () => {
    resetBlockIds();
    const board = createBoard(8);
    const I = getPieceDef('I').cells; // horizontal 1×4
    const active: ActivePiece = {
      instanceId: 'i',
      defId: 'I',
      cells: I,
      tint: 0,
      originRow: 2,
      originCol: 0,
      fallDir: 'down',
    };

    // Vertical I at (2,0) would go out of bounds upward if we kicked wrong;
    // in-place vertical fits at col 0. Place a block so in-place fails and a
    // rightward kick is required: block cells of vertical I at origin.
    board[2][0] = createBlock(0);

    const result = tryRotate(board, active, 'cw');
    expect(result).not.toBeNull();
    expect(sorted(result!.cells)).toEqual(
      sorted([
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
      ]),
    );
    // Must nudge off the blocked column.
    expect(result!.originCol).toBeGreaterThan(0);
    expect(canPlaceFrom(result!)).toBe(true);

    function canPlaceFrom(r: NonNullable<typeof result>) {
      for (const [dr, dc] of r.cells) {
        const row = r.originRow + dr;
        const col = r.originCol + dc;
        if (row < 0 || col < 0 || row >= 8 || col >= 8) return false;
        if (board[row][col] !== null) return false;
      }
      return true;
    }
  });

  it('tryRotate kicks horizontal I when flush against the right wall', () => {
    resetBlockIds();
    const board = createBoard(8);
    // Vertical I near right edge — rotating to horizontal needs left kick.
    const vertical = rotateCells(getPieceDef('I').cells, 'cw');
    const active: ActivePiece = {
      instanceId: 'i2',
      defId: 'I',
      cells: vertical,
      tint: 0,
      originRow: 1,
      originCol: 7,
      fallDir: 'down',
    };

    const result = tryRotate(board, active, 'cw');
    expect(result).not.toBeNull();
    expect(sorted(result!.cells)).toEqual(sorted(getPieceDef('I').cells));
    expect(result!.originCol + 3).toBeLessThan(8);
  });
});
