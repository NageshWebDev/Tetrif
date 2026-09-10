import { describe, expect, it } from 'vitest';
import {
  anyPowerBecameReady,
  clearCallout,
  clearIntensityFromRows,
  formatScoreDelta,
} from '../feedback';

describe('feedback helpers', () => {
  it('maps row counts to intensity 1–4', () => {
    expect(clearIntensityFromRows(1)).toBe(1);
    expect(clearIntensityFromRows(2)).toBe(2);
    expect(clearIntensityFromRows(3)).toBe(3);
    expect(clearIntensityFromRows(4)).toBe(4);
    expect(clearIntensityFromRows(8)).toBe(4);
  });

  it('uses TETRIF callouts (not candy phrases)', () => {
    expect(clearCallout(1, 0)).toBeNull();
    expect(clearCallout(2, 0)).toBe('DOUBLE');
    expect(clearCallout(3, 0)).toBe('TRIPLE');
    expect(clearCallout(4, 0)).toBe('TETRIF!');
    expect(clearCallout(2, 1)).toBe('CHAIN ×2');
    expect(clearCallout(1, 2)).toBe('CHAIN ×3');
  });

  it('formats score delta from engine award', () => {
    expect(formatScoreDelta(350)).toBe('+350');
    expect(formatScoreDelta(1200)).toBe('+1,200');
  });

  it('detects READY transition only once', () => {
    expect(
      anyPowerBecameReady(
        { bombReady: false, flipReady: false, slowReady: false },
        { bombReady: true, flipReady: true, slowReady: false },
      ),
    ).toBe(true);
    expect(
      anyPowerBecameReady(
        { bombReady: true, flipReady: true, slowReady: false },
        { bombReady: true, flipReady: true, slowReady: false },
      ),
    ).toBe(false);
  });
});
