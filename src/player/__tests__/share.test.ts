import { describe, expect, it } from 'vitest';
import {
  challengeShareText,
  formatChallengeBanner,
  possessiveName,
  signChallengeToken,
  verifyChallengeToken,
} from '../share';

describe('challenge share', () => {
  it('builds a beat-me message with mode, name, and link', () => {
    const text = challengeShareText(
      8420,
      'solid',
      'https://tetrif.vercel.app/?c=signed.token',
      'Sam',
    );
    expect(text).toContain('Sam scored 8,420');
    expect(text).toContain('Solid');
    expect(text).toContain('Think you can beat that?');
    expect(text).toContain('?c=signed.token');
  });

  it('falls back to I when no name', () => {
    expect(challengeShareText(100, 'fluid', 'https://x.test')).toContain('I scored');
    expect(challengeShareText(100, 'fluid', 'https://x.test')).toContain('Fluid');
  });

  it('formats possessive names', () => {
    expect(possessiveName('Sam')).toBe("Sam's");
    expect(possessiveName('Jess')).toBe("Jess'");
  });

  it('formats landing banner with player', () => {
    expect(
      formatChallengeBanner({ score: 33900, mode: 'fluid', player: 'Sam' }),
    ).toBe("Beat Sam's 33,900 score in Fluid mode.");
  });

  it('formats landing banner without player', () => {
    expect(formatChallengeBanner({ score: 1000, mode: 'solid', player: null })).toBe(
      'Beat 1,000 in Solid mode.',
    );
  });

  it('signs and verifies a challenge token', async () => {
    const token = await signChallengeToken(8420, 'solid', 'Sam');
    expect(token).toContain('.');
    await expect(verifyChallengeToken(token)).resolves.toEqual({
      score: 8420,
      mode: 'solid',
      player: 'Sam',
    });
  });

  it('rejects forged score in the payload', async () => {
    const token = await signChallengeToken(1000, 'fluid', 'Sam');
    const [payload, sig] = token.split('.');
    expect(payload && sig).toBeTruthy();
    // Flip a character in the payload base64 while keeping the old signature
    const tamperedPayload =
      payload!.slice(0, Math.max(1, payload!.length - 2)) +
      (payload!.endsWith('A') ? 'B' : 'A');
    await expect(verifyChallengeToken(`${tamperedPayload}.${sig}`)).resolves.toBeNull();
  });

  it('accepts a zero score challenge', async () => {
    const token = await signChallengeToken(0, 'solid', 'Nagesh1');
    await expect(verifyChallengeToken(token)).resolves.toEqual({
      score: 0,
      mode: 'solid',
      player: 'Nagesh1',
    });
  });

  it('rejects missing or garbage tokens', async () => {
    await expect(verifyChallengeToken('')).resolves.toBeNull();
    await expect(verifyChallengeToken('noperiod')).resolves.toBeNull();
    await expect(verifyChallengeToken('abc.def')).resolves.toBeNull();
  });
});
