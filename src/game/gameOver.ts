import { findValidPlacements } from './placement';
import type { Board, TrayPiece } from './types';

/** True if at least one tray piece has a legal placement on the board. */
export function hasAnyValidMove(board: Board, pieces: TrayPiece[]): boolean {
  for (const piece of pieces) {
    if (findValidPlacements(board, piece.cells).length > 0) return true;
  }
  return false;
}

export function canAnyPiecePlace(board: Board, pieces: TrayPiece[]): boolean {
  return hasAnyValidMove(board, pieces);
}
