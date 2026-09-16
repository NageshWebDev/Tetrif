/**
 * Store QA — continuous flow with scheduled gravity.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../audio/audio', () => ({
  playSound: vi.fn(),
  playPieceLock: vi.fn(),
  playLineClear: vi.fn(),
  playPowerReady: vi.fn(),
  playGravityFlip: vi.fn(),
  playBomb: vi.fn(),
  playPerfectClear: vi.fn(),
  setMuted: vi.fn(),
  setVolume: vi.fn(),
  getVolume: () => 0.7,
  unlockAudio: vi.fn(),
  isMuted: () => false,
}));

vi.mock('../audio/music', () => ({
  unlockMusic: vi.fn(),
  syncMusic: vi.fn(),
}));

import { useGameStore } from '../store/gameStore';

async function waitForPhase(phases: string[], timeoutMs = 5000): Promise<string> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const p = useGameStore.getState().phase;
    if (phases.includes(p)) return p;
    await new Promise((r) => setTimeout(r, 15));
  }
  throw new Error(`Timeout waiting for ${phases.join('|')}`);
}

describe('QA — continuous flow with scheduled gravity', () => {
  beforeEach(() => {
    useGameStore.setState({ animationsEnabled: false });
    useGameStore.getState().init();
    useGameStore.setState({ animationsEnabled: false });
  });

  it('keeps flowing under sticky current gravity', async () => {
    expect(useGameStore.getState().hardDrop()).toBe(true);
    await waitForPhase(['placing', 'gameOver']);
    if (useGameStore.getState().phase === 'gameOver') return;

    expect(useGameStore.getState().hardDrop()).toBe(true);
    await waitForPhase(['placing', 'gameOver']);
    expect(useGameStore.getState().debugStats.turns).toBeGreaterThanOrEqual(2);
  });
});
