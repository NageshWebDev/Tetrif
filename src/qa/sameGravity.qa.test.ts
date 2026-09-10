import { describe, expect, it } from 'vitest';
import { createBoard } from '../game/board';
import { resolveCascades } from '../game/cascades';
import { generatePieceSet } from '../game/generator';
import { hasAnyValidMove } from '../game/gameOver';
import { findValidPlacements, placePiece } from '../game/placement';
import type { Board, GravityDirection, TrayPiece } from '../game/types';

function playSession(dir: GravityDirection, maxTurns = 200) {
  let board: Board = createBoard();
  let tray: TrayPiece[] = generatePieceSet(3);
  let score = 0;
  let turns = 0;
  let clearTurns = 0;

  while (turns < maxTurns) {
    if (!hasAnyValidMove(board, tray)) break;
    let placed = false;
    for (const piece of [...tray]) {
      const spots = findValidPlacements(board, piece.cells);
      if (spots.length === 0) continue;
      const [r, c] = spots[0];
      board = placePiece(board, piece.cells, r, c, piece.tint);
      tray = tray.filter((p) => p.instanceId !== piece.instanceId);
      placed = true;
      break;
    }
    if (!placed) break;

    const result = resolveCascades(board, dir);
    board = result.board;
    score += result.scoreDelta;
    if (result.totalLines > 0) clearTurns += 1;
    turns += 1;
    if (result.crushed) break;
    if (tray.length === 0) tray = generatePieceSet(3);
  }

  return { turns, score, clearTurns };
}

describe('QA probe — same-direction gravity', () => {
  it('reports survival under greedy always-down play', () => {
    const runs = Array.from({ length: 25 }, () => playSession('down'));
    const avgTurns = runs.reduce((a, r) => a + r.turns, 0) / runs.length;
    const avgScore = runs.reduce((a, r) => a + r.score, 0) / runs.length;
    const hitCap = runs.filter((r) => r.turns >= 200).length;
    console.log(
      `\n[probe] always-down greedy: avgTurns=${avgTurns.toFixed(1)} avgScore=${avgScore.toFixed(0)} hit200=${hitCap}/25\n`,
    );
    expect(avgTurns).toBeGreaterThan(5);
  });
});
