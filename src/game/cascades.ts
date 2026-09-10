import { boardCols, boardRows } from './board';
import { applyGravity } from './gravity';
import {
  clearCompletedLines,
  countLines,
  findClearableLines,
  hasCrushDeath,
} from './clearing';
import { calculateScore, DEFAULT_SCORE_CONFIG } from './scoring';
import type { Board, CascadeResult, CascadeStep, GravityDirection, ScoreConfig } from './types';

/**
 * After gravity has been applied, resolve clear → same-direction gravity
 * until stable or crush death.
 */
export function resolveCascadesFromBoard(
  boardAfterGravity: Board,
  direction: GravityDirection,
  level = 1,
  config: ScoreConfig = DEFAULT_SCORE_CONFIG,
): CascadeResult {
  let board = boardAfterGravity;
  const steps: CascadeStep[] = [];
  let totalLines = 0;
  let scoreDelta = 0;
  let cascadeIndex = 0;
  // Finite board ⇒ cascades must terminate; guard anyway against runaway loops.
  const maxSteps = boardRows(board) * boardCols(board) + 2;

  // Crush check on the board after gravity (first slide or cascade re-gravity)
  if (hasCrushDeath(board, direction)) {
    return {
      board,
      steps,
      totalLines: 0,
      cascadeCount: 0,
      scoreDelta: 0,
      crushed: true,
    };
  }

  while (cascadeIndex < maxSteps) {
    const lines = findClearableLines(board, direction);
    const n = countLines(lines);
    if (n === 0) break;

    const boardAfterClear = clearCompletedLines(board, lines);
    const nextBoard = applyGravity(boardAfterClear, direction);

    const step: CascadeStep = {
      boardAfterGravity: nextBoard,
      lines,
      boardAfterClear,
      linesCleared: n,
    };
    steps.push(step);

    totalLines += n;
    scoreDelta += calculateScore(n, cascadeIndex, level, config);
    cascadeIndex += 1;
    board = nextBoard;

    if (hasCrushDeath(board, direction)) {
      return {
        board,
        steps,
        totalLines,
        cascadeCount: steps.length,
        scoreDelta,
        crushed: true,
      };
    }
  }

  if (cascadeIndex >= maxSteps && typeof console !== 'undefined') {
    console.warn('[tetrif] cascade resolution hit safety cap; stopping');
  }

  return {
    board,
    steps,
    totalLines,
    cascadeCount: steps.length,
    scoreDelta,
    crushed: false,
  };
}

/**
 * Apply gravity once, then cascade until stable or crushed.
 */
export function resolveCascades(
  board: Board,
  direction: GravityDirection,
  level = 1,
  config: ScoreConfig = DEFAULT_SCORE_CONFIG,
): CascadeResult {
  const afterFirst = applyGravity(board, direction);
  return resolveCascadesFromBoard(afterFirst, direction, level, config);
}
