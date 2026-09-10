import type { GravityDirection } from './types';

/** Inclusive bounds for pieces between gravity flips. */
export const MIN_PIECES_BETWEEN_FLIPS = 3;
export const MAX_PIECES_BETWEEN_FLIPS = 7;

function defaultNextInterval(rng: () => number = Math.random): number {
  const span = MAX_PIECES_BETWEEN_FLIPS - MIN_PIECES_BETWEEN_FLIPS + 1;
  return Math.floor(rng() * span) + MIN_PIECES_BETWEEN_FLIPS;
}

let intervalFn: () => number = () => defaultNextInterval();

/**
 * Random pieces until the next gravity flip (3–7 inclusive).
 * Gameplay must call this from engine logic only — never during React render.
 */
export function getNextGravityInterval(): number {
  return intervalFn();
}

/** Override interval generation (tests). Pass null to restore default. */
export function setNextGravityIntervalFn(fn: (() => number) | null): void {
  intervalFn = fn ?? (() => defaultNextInterval());
}

/** Pure helper: reverse vertical gravity. */
export function flipVerticalGravity(dir: GravityDirection): GravityDirection {
  return dir === 'down' ? 'up' : 'down';
}
