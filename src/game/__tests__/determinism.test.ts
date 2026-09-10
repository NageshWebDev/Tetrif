import { describe, expect, it } from 'vitest';
import { applyGravity } from '../gravity';
import { createBoard, createBlock, resetBlockIds } from '../board';
import { resolveCascades } from '../cascades';
import { generatePieceSet } from '../generator';

describe('determinism', () => {
  it('same board + gravity → same result', () => {
    resetBlockIds();
    const board = createBoard(8);
    board[0][0] = createBlock(0);
    board[0][3] = createBlock(0);
    board[2][1] = createBlock(0);
    board[5][5] = createBlock(0);

    const a = resolveCascades(board, 'down');
    const b = resolveCascades(board, 'down');

    expect(
      a.board.map((r) => r.map((c) => (c ? 1 : 0))),
    ).toEqual(b.board.map((r) => r.map((c) => (c ? 1 : 0))));
    expect(a.scoreDelta).toBe(b.scoreDelta);
  });

  it('piece generator is reproducible with seeded rng', () => {
    let i = 0;
    const seq = [0.1, 0.5, 0.9, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.15, 0.25, 0.35];
    const rng = () => seq[i++ % seq.length];
    i = 0;
    const a = generatePieceSet(3, rng);
    i = 0;
    const b = generatePieceSet(3, rng);
    expect(a.map((p) => p.defId)).toEqual(b.map((p) => p.defId));
  });

  it('applyGravity does not mutate input', () => {
    resetBlockIds();
    const board = createBoard(8);
    board[1][1] = createBlock(0);
    const before = board.map((r) => r.map((c) => c?.id ?? null));
    applyGravity(board, 'down');
    const after = board.map((r) => r.map((c) => c?.id ?? null));
    expect(after).toEqual(before);
  });
});
