import { describe, expect, it } from 'vitest';
import {
  challengeShareText,
  formatChallengeBanner,
  possessiveName,
} from '../share';

describe('challenge share', () => {
  it('builds a beat-me message with mode, name, and link', () => {
    const text = challengeShareText(
      8420,
      'solid',
      'https://tetrif.vercel.app/?challenge=8420&mode=solid&player=Sam',
      'Sam',
    );
    expect(text).toContain('Sam scored 8,420');
    expect(text).toContain('Solid');
    expect(text).toContain('Think you can beat that?');
    expect(text).toContain('player=Sam');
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
});
