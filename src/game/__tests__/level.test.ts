import { describe, expect, it } from 'vitest';
import { fallMsForLevel, levelFromLines, speedFromLevel } from '../level';

describe('level / speed', () => {
  it('starts at level 1 and rises every 6 lines', () => {
    expect(levelFromLines(0)).toBe(1);
    expect(levelFromLines(5)).toBe(1);
    expect(levelFromLines(6)).toBe(2);
    expect(levelFromLines(12)).toBe(3);
    expect(levelFromLines(18)).toBe(4);
  });

  it('speeds up fall interval gently with level', () => {
    expect(fallMsForLevel(1)).toBe(700);
    expect(fallMsForLevel(1)).toBeGreaterThan(fallMsForLevel(5));
    expect(fallMsForLevel(5)).toBe(588);
    expect(fallMsForLevel(6)).toBe(560);
    expect(fallMsForLevel(12)).toBe(392);
    expect(fallMsForLevel(20)).toBe(168);
    expect(fallMsForLevel(25)).toBe(120);
  });

  it('caps displayed speed', () => {
    expect(speedFromLevel(1)).toBe(1);
    expect(speedFromLevel(25)).toBe(20);
  });

  it('blitz shortens fall interval vs normal at same level', () => {
    expect(fallMsForLevel(1, true)).toBeLessThan(fallMsForLevel(1, false));
    expect(fallMsForLevel(1, true)).toBe(fallMsForLevel(5, false));
  });
});
