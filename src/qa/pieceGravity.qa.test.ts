import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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

import { createBoard, createBlock } from '../game/board';
import {
  getNextGravityInterval,
  MAX_PIECES_BETWEEN_FLIPS,
  MIN_PIECES_BETWEEN_FLIPS,
  setNextGravityIntervalFn,
} from '../game/pieceGravity';
import { useGameStore } from '../store/gameStore';

async function waitForPhase(phases: string[], timeoutMs = 5000): Promise<string> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const p = useGameStore.getState().phase;
    if (phases.includes(p)) return p;
    await new Promise((r) => setTimeout(r, 15));
  }
  throw new Error(
    `Timeout waiting for ${phases.join('|')}, stuck in ${useGameStore.getState().phase}`,
  );
}

async function lockMono(): Promise<void> {
  useGameStore.setState({
    activePiece: {
      instanceId: `p-${Math.random()}`,
      defId: 'mono',
      cells: [[0, 0]],
      tint: 0,
      originRow: 0,
      originCol: 3,
      fallDir: useGameStore.getState().currentGravity,
    },
    bombOrb: null,
    phase: 'placing',
  });
  const ok = useGameStore.getState().hardDrop();
  if (!ok) throw new Error('hardDrop failed');
  await waitForPhase(['placing', 'gameOver']);
}

describe('pieceGravity helper', () => {
  afterEach(() => setNextGravityIntervalFn(null));

  it('returns values in 3–7 inclusive', () => {
    for (let i = 0; i < 40; i++) {
      const n = getNextGravityInterval();
      expect(n).toBeGreaterThanOrEqual(MIN_PIECES_BETWEEN_FLIPS);
      expect(n).toBeLessThanOrEqual(MAX_PIECES_BETWEEN_FLIPS);
    }
  });

  it('supports injectable interval fn', () => {
    setNextGravityIntervalFn(() => 5);
    expect(getNextGravityInterval()).toBe(5);
  });
});

describe('piece-based gravity flips', () => {
  beforeEach(() => {
    setNextGravityIntervalFn(() => 3);
    useGameStore.setState({
      animationsEnabled: false,
      settingsOpen: false,
      appScreen: 'game',
    });
    useGameStore.getState().init();
    useGameStore.setState({
      animationsEnabled: false,
      appScreen: 'game',
      fluidMode: true,
      piecesUntilGravityFlip: 3,
      currentGravity: 'down',
      nextGravity: 'up',
    });
  });

  afterEach(() => setNextGravityIntervalFn(null));

  it('starts DOWN with a fresh interval', () => {
    expect(useGameStore.getState().currentGravity).toBe('down');
    expect(useGameStore.getState().piecesUntilGravityFlip).toBeGreaterThanOrEqual(3);
    expect(useGameStore.getState().piecesUntilGravityFlip).toBeLessThanOrEqual(7);
  });

  it('decrements once per completed piece turn and flips at zero', async () => {
    useGameStore.setState({ piecesUntilGravityFlip: 3 });
    await lockMono();
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(2);
    expect(useGameStore.getState().currentGravity).toBe('down');

    await lockMono();
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(1);
    expect(useGameStore.getState().currentGravity).toBe('down');

    setNextGravityIntervalFn(() => 7);
    await lockMono();
    expect(useGameStore.getState().currentGravity).toBe('up');
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(7);
    expect(useGameStore.getState().activePiece?.fallDir).toBe('up');
  });

  it('hard drop counts as exactly one turn', async () => {
    useGameStore.setState({ piecesUntilGravityFlip: 2 });
    await lockMono();
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(1);
  });

  it('Bomb does not decrement the counter', async () => {
    useGameStore.setState({
      piecesUntilGravityFlip: 4,
      bombCharge: 10,
      bombReady: true,
      activePiece: null,
      board: createBoard(8),
    });
    expect(useGameStore.getState().activateBomb()).toBe(true);
    expect(useGameStore.getState().activateBomb()).toBe(true);
    await waitForPhase(['placing', 'gameOver']);
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(4);
  });

  it('Slow does not decrement the gravity counter by itself', () => {
    useGameStore.setState({
      piecesUntilGravityFlip: 4,
      slowCharge: 10,
      slowReady: true,
      slowPiecesRemaining: 0,
      bombOrb: null,
      phase: 'placing',
      activePiece: {
        instanceId: 's',
        defId: 'mono',
        cells: [[0, 0]],
        tint: 0,
        originRow: 0,
        originCol: 3,
        fallDir: 'down',
      },
    });
    expect(useGameStore.getState().activateSlow()).toBe(true);
    expect(useGameStore.getState().slowPiecesRemaining).toBe(3);
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(4);
  });

  it('pause/resume leaves the counter unchanged', () => {
    useGameStore.setState({ piecesUntilGravityFlip: 3, phase: 'placing' });
    useGameStore.getState().togglePause();
    expect(useGameStore.getState().phase).toBe('paused');
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(3);
    useGameStore.getState().resume();
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(3);
  });

  it('restart resets gravity to DOWN with a fresh interval', () => {
    useGameStore.setState({
      currentGravity: 'up',
      nextGravity: 'down',
      piecesUntilGravityFlip: 1,
    });
    setNextGravityIntervalFn(() => 5);
    useGameStore.getState().restart();
    useGameStore.setState({ animationsEnabled: false });
    expect(useGameStore.getState().currentGravity).toBe('down');
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(5);
  });

  it('Solid flip packs locked blocks toward new gravity', async () => {
    const board = createBoard(8);
    board[3][5] = createBlock(0);
    board[4][5] = createBlock(0);
    useGameStore.setState({
      board,
      fluidMode: false,
      animationsEnabled: false,
      phase: 'placing',
      currentGravity: 'down',
      nextGravity: 'up',
      piecesUntilGravityFlip: 5,
      activePiece: null,
    });
    useGameStore.getState().rotateGravity();
    await waitForPhase(['placing', 'gameOver']);
    const after = useGameStore.getState().board;
    expect(useGameStore.getState().currentGravity).toBe('up');
    expect(after[0][5]).not.toBeNull();
    expect(after[1][5]).not.toBeNull();
    expect(after[3][5]).toBeNull();
    expect(after[4][5]).toBeNull();
  });

  it('Fluid flip packs toward the new direction', async () => {
    const board = createBoard(14, 8);
    board[12][3] = createBlock(0);
    const id = board[12][3]!.id;
    useGameStore.setState({
      board,
      boardPreset: 'classic',
      fluidMode: true,
      animationsEnabled: false,
      phase: 'placing',
      currentGravity: 'down',
      nextGravity: 'up',
      tray: [{ instanceId: 'n', defId: 'mono', cells: [[0, 0]], tint: 0 }],
      activePiece: null,
    });
    useGameStore.getState().rotateGravity();
    await waitForPhase(['placing', 'gameOver']);
    const after = useGameStore.getState().board;
    expect(after[0][3]?.id).toBe(id);
    expect(after[12][3]).toBeNull();
  });

  it('game over freezes the counter', () => {
    useGameStore.setState({ piecesUntilGravityFlip: 2, phase: 'placing' });
    useGameStore.getState().debugSimulateGameOver();
    expect(useGameStore.getState().phase).toBe('gameOver');
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(2);
  });
});
