import { describe, expect, it } from 'vitest';
import {
  addSlowCharge,
  effectiveFallMs,
  isSlowReady,
  SLOW_MAX,
  SLOW_PIECE_COUNT,
} from '../slow';

describe('slow charge', () => {
  it('adds lines and caps at SLOW_MAX', () => {
    expect(addSlowCharge(0, 2)).toBe(2);
    expect(addSlowCharge(9, 4)).toBe(SLOW_MAX);
    expect(addSlowCharge(10, 5)).toBe(SLOW_MAX);
    expect(isSlowReady(10)).toBe(true);
    expect(isSlowReady(9)).toBe(false);
  });

  it('doubles fall interval while pieces remain', () => {
    expect(effectiveFallMs(400, 0)).toBe(400);
    expect(effectiveFallMs(400, 3)).toBe(800);
    expect(effectiveFallMs(300, 1)).toBe(600);
    expect(SLOW_PIECE_COUNT).toBe(3);
  });
});
