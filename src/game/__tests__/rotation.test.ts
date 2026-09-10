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

  it('tryRotate succeeds in open space and fails when blocked', () => {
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
    expect(sorted(ok!)).toEqual(sorted(rotateCells(L, 'cw')));

    const rotated = rotateCells(L, 'cw');
    for (const [dr, dc] of rotated) {
      board[3 + dr][2 + dc] = createBlock(0);
    }
    expect(tryRotate(board, active, 'cw')).toBeNull();
  });
});
