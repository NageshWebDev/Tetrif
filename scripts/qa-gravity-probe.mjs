/**
 * Design-probe: always pull the same gravity direction.
 * Measures how often one-direction play clears lines / survives.
 */
import { playSound, setMuted, unlockAudio } from '../src/audio/audio';

// Silence
void playSound; void setMuted; void unlockAudio;

import { findValidPlacements } from '../src/game/placement';
import { createBoard } from '../src/game/board';
import { generatePieceSet } from '../src/game/generator';
import { placePiece } from '../src/game/placement';
import { resolveCascades } from '../src/game/cascades';
import { hasAnyValidMove } from '../src/game/gameOver';
import type { Board, GravityDirection, TrayPiece } from '../src/game/types';

function playSession(dir: GravityDirection, maxTurns = 200) {
  let board: Board = createBoard();
  let tray: TrayPiece[] = generatePieceSet(3);
  let score = 0;
  let turns = 0;
  let sameDir = 0;
  let clears = 0;

  while (turns < maxTurns) {
    if (!hasAnyValidMove(board, tray)) break;
    // Prefer piece that fits; place greedily top-left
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
    if (result.totalLines > 0) clears += 1;
    turns += 1;
    sameDir += 1;
    if (tray.length === 0) tray = generatePieceSet(3);
  }

  return { turns, score, clears, sameDir, alive: hasAnyValidMove(board, tray) };
}

const dirs: GravityDirection[] = ['right', 'down', 'left', 'up'];
console.log('Always-same-gravity probe (greedy top-left placement)\n');
for (const d of dirs) {
  const runs = Array.from({ length: 20 }, () => playSession(d));
  const avgTurns = runs.reduce((a, r) => a + r.turns, 0) / runs.length;
  const avgScore = runs.reduce((a, r) => a + r.score, 0) / runs.length;
  const avgClears = runs.reduce((a, r) => a + r.clears, 0) / runs.length;
  const hitCap = runs.filter((r) => r.turns >= 200).length;
  console.log(
    `${d.padEnd(6)} avgTurns=${avgTurns.toFixed(1)} avgScore=${avgScore.toFixed(0)} avgClearTurns=${avgClears.toFixed(1)} hit200cap=${hitCap}/20`,
  );
}
