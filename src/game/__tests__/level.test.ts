import { describe, expect, it } from 'vitest';
import { fallMsForLevel, levelFromLines, speedFromLevel } from '../level';

describe('level / speed', () => {
  it('starts at level 1 and rises every 10 lines', () => {
    expect(levelFromLines(0)).toBe(1);
    expect(levelFromLines(9)).toBe(1);
    expect(levelFromLines(10)).toBe(2);
    expect(levelFromLines(25)).toBe(3);
  });

  it('speeds up fall interval with level', () => {
    expect(fallMsForLevel(1)).toBeGreaterThan(fallMsForLevel(5));
    expect(fallMsForLevel(20)).toBe(70);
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
