import { describe, expect, it } from 'vitest';
import { sanitizeName, isValidName, NAME_MAX } from '../profile';
import { signScore, verifyScore } from '../integrity';

describe('player profile helpers', () => {
  it('sanitizes and caps display names', () => {
    expect(sanitizeName('  Ace   Pilot  ')).toBe('Ace Pilot');
    expect(sanitizeName('x'.repeat(40)).length).toBe(NAME_MAX);
    expect(isValidName('')).toBe(false);
    expect(isValidName('A')).toBe(true);
  });

  it('signs and verifies local best scores', async () => {
    const id = 'test-player-id';
    const sig = await signScore(id, 1200);
    expect(await verifyScore(id, 1200, sig)).toBe(true);
    expect(await verifyScore(id, 1201, sig)).toBe(false);
  });
});
