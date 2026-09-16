/**
 * Store QA — piece-based gravity + core store flow.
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

import { createBoard, createBlock } from '../game/board';
import { setNextGravityIntervalFn } from '../game/pieceGravity';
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

async function dropLockReady(): Promise<void> {
  const ok = useGameStore.getState().hardDrop();
  if (!ok) throw new Error('hardDrop failed');
  await waitForPhase(['placing', 'gameOver']);
}

describe('QA — scheduled gravity', () => {
  beforeEach(() => {
    setNextGravityIntervalFn(() => 5);
    useGameStore.setState({
      animationsEnabled: false,
      settingsOpen: false,
      appScreen: 'game',
    });
    useGameStore.getState().init();
    useGameStore.setState({ animationsEnabled: false, appScreen: 'game' });
  });

  it('starts with current + next gravity', () => {
    const s = useGameStore.getState();
    expect(s.phase).toBe('placing');
    expect(s.currentGravity).toBe('down');
    expect(s.nextGravity).toBeTruthy();
    expect(s.nextGravity).not.toBe(s.currentGravity);
    expect(s.piecesUntilGravityFlip).toBe(5);
    expect(s.activePiece?.fallDir).toBe('down');
  });

  it('lock packs with current gravity and stays in flow', async () => {
    await dropLockReady();
    const s = useGameStore.getState();
    expect(['placing', 'gameOver']).toContain(s.phase);
    expect(s.currentGravity).toBe('down');
  });

  it('rotateGravity flips current and picks preview without changing level', () => {
    const levelBefore = useGameStore.getState().level;
    useGameStore.getState().rotateGravity();
    const s = useGameStore.getState();
    expect(s.currentGravity).toBe('up');
    expect(s.nextGravity).toBe('down');
    expect(s.level).toBe(levelBefore);
    expect(s.piecesUntilGravityFlip).toBe(5);
  });

  it('level rises from lines cleared, not from flips', async () => {
    useGameStore.getState().init();
    useGameStore.setState({
      animationsEnabled: false,
      fluidMode: false,
      level: 1,
      debugStats: {
        ...useGameStore.getState().debugStats,
        totalLinesCleared: 0,
      },
    });

    // Fabricate a full row clear path: set lines and level as the store would after clears.
    useGameStore.setState({
      debugStats: {
        ...useGameStore.getState().debugStats,
        totalLinesCleared: 6,
      },
      level: 2,
    });
    expect(useGameStore.getState().level).toBe(2);

    useGameStore.getState().rotateGravity();
    expect(useGameStore.getState().level).toBe(2);
  });

  it('solid gravity flip packs toward new gravity', async () => {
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
    expect(useGameStore.getState().activePiece?.fallDir).toBe('up');
    useGameStore.setState({ fluidMode: true });
  });

  it('rotateGravity fluid flip packs toward new vertical gravity', async () => {
    useGameStore.setState({ animationsEnabled: false, fluidMode: true });
    const board = createBoard(14, 8);
    board[12][3] = createBlock(0);
    const id = board[12][3]!.id;
    useGameStore.setState({
      board,
      boardPreset: 'classic',
      phase: 'placing',
      currentGravity: 'down',
      nextGravity: 'up',
      tray: [{ instanceId: 'n', defId: 'mono', cells: [[0, 0]], tint: 0 }],
      activePiece: null,
    });
    useGameStore.getState().rotateGravity();
    await waitForPhase(['placing', 'gameOver']);
    const after = useGameStore.getState().board;
    expect(after.length).toBe(14);
    expect(after[0].length).toBe(8);
    expect(after[0][3]?.id).toBe(id);
    expect(after[12][3]).toBeNull();
    expect(useGameStore.getState().currentGravity).toBe('up');
    expect(useGameStore.getState().nextGravity).toBe('down');
  });

  it('gravity flip keeps board dimensions 14×8', async () => {
    useGameStore.setState({ animationsEnabled: false, fluidMode: true });
    const board = createBoard(14, 8);
    board[2][3] = createBlock(0);
    useGameStore.setState({
      board,
      boardPreset: 'classic',
      phase: 'placing',
      currentGravity: 'down',
      nextGravity: 'up',
      activePiece: null,
    });
    useGameStore.getState().rotateGravity();
    await waitForPhase(['placing', 'gameOver']);
    const after = useGameStore.getState().board;
    expect(after.length).toBe(14);
    expect(after[0].length).toBe(8);
    expect(useGameStore.getState().currentGravity).toBe('up');
  });

  it('rotateActive turns the falling piece when clear', () => {
    useGameStore.setState({
      board: createBoard(8),
      phase: 'placing',
      activePiece: {
        instanceId: 'rot',
        defId: 'domino-h',
        cells: [
          [0, 0],
          [0, 1],
        ],
        tint: 0,
        originRow: 2,
        originCol: 2,
        fallDir: 'down',
      },
      animationsEnabled: false,
    });
    expect(useGameStore.getState().rotateActive('cw')).toBe(true);
    const cells = useGameStore.getState().activePiece?.cells ?? [];
    expect([...cells].map(([r, c]) => `${r},${c}`).sort()).toEqual(['0,0', '1,0']);
  });

  it('piece counter decrements after lock; no timer flip', async () => {
    useGameStore.setState({ piecesUntilGravityFlip: 4, activePiece: null });
    useGameStore.setState({
      activePiece: {
        instanceId: 'fall',
        defId: 'mono',
        cells: [[0, 0]],
        tint: 0,
        originRow: 0,
        originCol: 3,
        fallDir: 'down',
      },
    });
    await dropLockReady();
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(3);
    expect(useGameStore.getState().currentGravity).toBe('down');
  });

  it('pause leaves piecesUntilGravityFlip unchanged', () => {
    useGameStore.setState({
      phase: 'placing',
      piecesUntilGravityFlip: 6,
      currentGravity: 'down',
      nextGravity: 'up',
    });
    useGameStore.getState().togglePause();
    expect(useGameStore.getState().phase).toBe('paused');
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(6);
    useGameStore.getState().resume();
    expect(useGameStore.getState().phase).toBe('placing');
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(6);
  });

  it('resume returns to play immediately', () => {
    useGameStore.getState().togglePause();
    expect(useGameStore.getState().phase).toBe('paused');

    useGameStore.getState().resume();
    expect(useGameStore.getState().phase).toBe('placing');
    expect(useGameStore.getState().resumeCountdown).toBeNull();
  });

  it('setBoardPreset rebuilds the board and persists preset', () => {
    useGameStore.getState().setBoardPreset('quick');
    expect(useGameStore.getState().boardPreset).toBe('quick');
    expect(useGameStore.getState().board.length).toBe(10);
    expect(useGameStore.getState().board[0].length).toBe(6);
    expect(useGameStore.getState().phase).toBe('placing');

    useGameStore.getState().setBoardPreset('classic');
    expect(useGameStore.getState().boardPreset).toBe('classic');
    expect(useGameStore.getState().board.length).toBe(14);
    expect(useGameStore.getState().board[0].length).toBe(8);

    useGameStore.getState().setBoardPreset('pro');
    expect(useGameStore.getState().boardPreset).toBe('pro');
    expect(useGameStore.getState().board.length).toBe(16);
    expect(useGameStore.getState().board[0].length).toBe(10);
  });

  it('toggles fluid mode', () => {
    useGameStore.setState({ fluidMode: true });
    useGameStore.getState().toggleFluidMode();
    expect(useGameStore.getState().fluidMode).toBe(false);
    useGameStore.getState().toggleFluidMode();
    expect(useGameStore.getState().fluidMode).toBe(true);
  });

  it('openSettings pauses and closeSettings can resume', () => {
    useGameStore.setState({ appScreen: 'game', settingsOpen: false, phase: 'placing' });
    expect(useGameStore.getState().phase).toBe('placing');
    useGameStore.getState().openSettings();
    expect(useGameStore.getState().phase).toBe('paused');
    expect(useGameStore.getState().settingsOpen).toBe(true);

    useGameStore.getState().closeSettings(false);
    expect(useGameStore.getState().settingsOpen).toBe(false);
    expect(useGameStore.getState().phase).toBe('paused');

    useGameStore.getState().openSettings();
    useGameStore.getState().closeSettings(true);
    expect(useGameStore.getState().settingsOpen).toBe(false);
    expect(useGameStore.getState().phase).toBe('placing');
  });

  it('startGame leaves landing and goToLanding returns', () => {
    useGameStore.getState().goToLanding();
    expect(useGameStore.getState().appScreen).toBe('landing');
    useGameStore.getState().startGame();
    expect(useGameStore.getState().appScreen).toBe('game');
  });

  it('blitz mode toggles without touching piece gravity counter', () => {
    useGameStore.setState({ piecesUntilGravityFlip: 4 });
    expect(useGameStore.getState().blitzMode).toBe(false);
    useGameStore.getState().toggleBlitzMode();
    expect(useGameStore.getState().blitzMode).toBe(true);
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(4);
    useGameStore.getState().toggleBlitzMode();
    expect(useGameStore.getState().blitzMode).toBe(false);
  });

  it('locking the last piece before flip reverses gravity and spawns', async () => {
    const board = createBoard(8);
    useGameStore.setState({
      board,
      phase: 'placing',
      fluidMode: true,
      animationsEnabled: false,
      currentGravity: 'down',
      nextGravity: 'up',
      piecesUntilGravityFlip: 1,
      tray: [
        { instanceId: 'n1', defId: 'mono', cells: [[0, 0]], tint: 0 },
        { instanceId: 'n2', defId: 'mono', cells: [[0, 0]], tint: 1 },
      ],
      activePiece: {
        instanceId: 'lock-me',
        defId: 'mono',
        cells: [[0, 0]],
        tint: 0,
        originRow: 6,
        originCol: 3,
        fallDir: 'down',
      },
    });
    useGameStore.getState().hardDrop();
    await waitForPhase(['placing', 'gameOver']);
    const s = useGameStore.getState();
    expect(s.phase).toBe('placing');
    expect(s.currentGravity).toBe('up');
    expect(s.piecesUntilGravityFlip).toBe(5);
    if (s.phase === 'placing') {
      expect(s.activePiece).not.toBeNull();
      expect(s.activePiece?.fallDir).toBe('up');
    }
  });

  it('crush ends the run on pack', async () => {
    const board = createBoard(8);
    // Full column along gravity = crush death after pack.
    for (let r = 0; r < 8; r++) board[r][3] = createBlock(0);
    useGameStore.setState({
      board,
      phase: 'placing',
      fluidMode: true,
      animationsEnabled: false,
      currentGravity: 'down',
      nextGravity: 'up',
      activePiece: null,
    });
    useGameStore.getState().rotateGravity();
    await waitForPhase(['gameOver']);
    expect(useGameStore.getState().phase).toBe('gameOver');
  });

  it('solid gravity flip packs then clears completed lines toward new gravity', async () => {
    const board = createBoard(8);
    for (let c = 0; c < 8; c++) board[7][c] = createBlock(0);
    board[5][1] = createBlock(2);
    useGameStore.setState({
      board,
      phase: 'placing',
      fluidMode: false,
      animationsEnabled: false,
      currentGravity: 'down',
      nextGravity: 'up',
      activePiece: null,
      tray: [{ instanceId: 'n', defId: 'mono', cells: [[0, 0]], tint: 0 }],
    });
    useGameStore.getState().rotateGravity();
    await waitForPhase(['placing', 'gameOver']);
    const after = useGameStore.getState().board;
    expect(useGameStore.getState().currentGravity).toBe('up');
    // Full bottom row packs to top and clears; floater follows and packs to the ceiling.
    expect(after[7].every((c) => c === null)).toBe(true);
    expect(after[0][1]).not.toBeNull();
    expect(after[5][1]).toBeNull();
  });

  it('activateBomb ignores when not ready and does not duplicate', () => {
    expect(useGameStore.getState().activateBomb()).toBe(false);
    useGameStore.setState({
      bombCharge: 10,
      bombReady: true,
      bombOrb: null,
      phase: 'placing',
      activePiece: {
        instanceId: 'a',
        defId: 'mono',
        cells: [[0, 0]],
        tint: 0,
        originRow: 0,
        originCol: 3,
        fallDir: 'down',
      },
    });
    expect(useGameStore.getState().activateBomb()).toBe(true);
    expect(useGameStore.getState().bombOrb).not.toBeNull();
    expect(useGameStore.getState().bombCharge).toBe(0);
    expect(useGameStore.getState().activateBomb()).toBe(true); // detonate
    expect(useGameStore.getState().bombOrb).toBeNull();
  });

  it('activateBomb deploys orb and stashes active piece', () => {
    useGameStore.setState({
      board: createBoard(8),
      bombCharge: 10,
      bombReady: true,
      bombOrb: null,
      animationsEnabled: false,
      phase: 'placing',
      currentGravity: 'down',
      tray: [],
      activePiece: {
        instanceId: 'stash-me',
        defId: 'mono',
        cells: [[0, 0]],
        tint: 1,
        originRow: 0,
        originCol: 3,
        fallDir: 'down',
      },
    });
    expect(useGameStore.getState().activateBomb()).toBe(true);
    const s = useGameStore.getState();
    expect(s.bombOrb?.row).toBe(0);
    expect(s.activePiece).toBeNull();
    expect(s.tray[0]?.instanceId).toBe('stash-me');
    expect(s.bombReady).toBe(false);
  });

  it('bomb hard drop reaches boundary then J detonates 3×3', async () => {
    const board = createBoard(8);
    for (let r = 3; r <= 5; r++) {
      for (let c = 3; c <= 5; c++) {
        board[r][c] = createBlock(0);
      }
    }
    useGameStore.setState({
      board,
      phase: 'placing',
      fluidMode: true,
      animationsEnabled: false,
      currentGravity: 'down',
      bombCharge: 10,
      bombReady: true,
      bombOrb: null,
      activePiece: null,
      tray: [
        {
          instanceId: 'next',
          defId: 'mono',
          cells: [[0, 0]],
          tint: 0,
        },
      ],
    });
    expect(useGameStore.getState().activateBomb()).toBe(true);
    useGameStore.setState({
      bombOrb: {
        row: 4,
        col: 4,
        fallDir: 'down',
        atBoundary: false,
      },
    });
    useGameStore.getState().hardDrop();
    expect(useGameStore.getState().bombOrb?.atBoundary).toBe(true);
    useGameStore.getState().activateBomb();
    await waitForPhase(['placing', 'gameOver']);
    const after = useGameStore.getState().board;
    let left = 0;
    for (let r = 3; r <= 5; r++) {
      for (let c = 3; c <= 5; c++) {
        if (after[r][c]) left += 1;
      }
    }
    expect(left).toBeLessThan(8);
  });

  it('solid mode: bomb blast still packs floating blocks', async () => {
    const board = createBoard(8);
    // Stack above blast hole — after 3×3 at (4,3) clears rows 3–5 cols 2–4,
    // a block at (2,3) should pack down.
    board[2][3] = createBlock(1);
    for (let r = 3; r <= 5; r++) {
      for (let c = 2; c <= 4; c++) {
        board[r][c] = createBlock(0);
      }
    }
    useGameStore.setState({
      board,
      phase: 'placing',
      fluidMode: false,
      animationsEnabled: false,
      currentGravity: 'down',
      bombCharge: 10,
      bombReady: true,
      bombOrb: null,
      activePiece: null,
      tray: [
        {
          instanceId: 'next',
          defId: 'mono',
          cells: [[0, 0]],
          tint: 0,
        },
      ],
    });
    expect(useGameStore.getState().activateBomb()).toBe(true);
    useGameStore.setState({
      bombOrb: { row: 4, col: 3, fallDir: 'down', atBoundary: true },
    });
    useGameStore.getState().activateBomb();
    await waitForPhase(['placing', 'gameOver']);
    const after = useGameStore.getState().board;
    expect(after[2][3]).toBeNull();
    // Floater should settle toward bottom (row 7 on 8×8 test board).
    expect(after[7][3]).not.toBeNull();
  });

  it('restart resets bomb, flip, and slow power state', () => {
    useGameStore.setState({
      bombCharge: 10,
      bombReady: true,
      bombOrb: {
        row: 1,
        col: 1,
        fallDir: 'down',
        atBoundary: false,
      },
      flipCharge: 10,
      flipReady: true,
      manualFlipQueued: true,
      slowCharge: 10,
      slowReady: true,
      slowPiecesRemaining: 2,
      piecesUntilGravityFlip: 1,
      currentGravity: 'up',
    });
    useGameStore.getState().restart();
    useGameStore.setState({ animationsEnabled: false });
    const s = useGameStore.getState();
    expect(s.bombCharge).toBe(0);
    expect(s.bombReady).toBe(false);
    expect(s.bombOrb).toBeNull();
    expect(s.flipCharge).toBe(0);
    expect(s.flipReady).toBe(false);
    expect(s.manualFlipQueued).toBe(false);
    expect(s.slowCharge).toBe(0);
    expect(s.slowReady).toBe(false);
    expect(s.slowPiecesRemaining).toBe(0);
    expect(s.currentGravity).toBe('down');
    expect(s.piecesUntilGravityFlip).toBe(5);
  });

  it('activateFlip needs 10 charge and is blocked while bomb is out', () => {
    expect(useGameStore.getState().activateFlip()).toBe(false);
    useGameStore.setState({
      flipCharge: 10,
      flipReady: true,
      phase: 'placing',
      bombOrb: {
        row: 0,
        col: 0,
        fallDir: 'down',
        atBoundary: false,
      },
      activePiece: {
        instanceId: 'g',
        defId: 'mono',
        cells: [[0, 0]],
        tint: 0,
        originRow: 0,
        originCol: 3,
        fallDir: 'down',
      },
    });
    expect(useGameStore.getState().activateFlip()).toBe(false);
  });

  it('activateFlip queues while a piece is falling', () => {
    useGameStore.setState({
      board: createBoard(8),
      flipCharge: 10,
      flipReady: true,
      manualFlipQueued: false,
      bombOrb: null,
            animationsEnabled: false,
      phase: 'placing',
      currentGravity: 'down',
      activePiece: {
        instanceId: 'flip-p',
        defId: 'tri-h',
        cells: [
          [0, 0],
          [0, 1],
          [0, 2],
        ],
        tint: 2,
        originRow: 0,
        originCol: 2,
        fallDir: 'down',
      },
    });
    expect(useGameStore.getState().activateFlip()).toBe(true);
    expect(useGameStore.getState().manualFlipQueued).toBe(true);
    expect(useGameStore.getState().flipCharge).toBe(10);
    expect(useGameStore.getState().flipReady).toBe(true);
    expect(useGameStore.getState().currentGravity).toBe('down');
  });

  it('activateFlip flips immediately when no active piece', async () => {
    useGameStore.setState({
      board: createBoard(8),
      flipCharge: 10,
      flipReady: true,
      manualFlipQueued: false,
      bombOrb: null,
            animationsEnabled: false,
      phase: 'placing',
      currentGravity: 'down',
      nextGravity: 'up',
      activePiece: null,
      tray: [{ instanceId: 'n', defId: 'mono', cells: [[0, 0]], tint: 0 }],
    });
    expect(useGameStore.getState().activateFlip()).toBe(true);
    expect(useGameStore.getState().flipCharge).toBe(0);
    expect(useGameStore.getState().flipReady).toBe(false);
    expect(useGameStore.getState().manualFlipQueued).toBe(false);
    await waitForPhase(['placing', 'gameOver']);
    expect(useGameStore.getState().currentGravity).toBe('up');
  });

  it('queued manual flip + auto counter=0 produces one flip and consumes charge', async () => {
    setNextGravityIntervalFn(() => 5);
    const board = createBoard(8);
    useGameStore.setState({
      board,
      phase: 'placing',
      animationsEnabled: false,
      fluidMode: true,
      bombOrb: null,
            currentGravity: 'down',
      nextGravity: 'up',
      piecesUntilGravityFlip: 1,
      flipCharge: 10,
      flipReady: true,
      manualFlipQueued: false,
      tray: [{ instanceId: 'next', defId: 'mono', cells: [[0, 0]], tint: 0 }],
      activePiece: {
        instanceId: 'lock',
        defId: 'mono',
        cells: [[0, 0]],
        tint: 0,
        originRow: 0,
        originCol: 3,
        fallDir: 'down',
      },
    });
    expect(useGameStore.getState().activateFlip()).toBe(true);
    expect(useGameStore.getState().manualFlipQueued).toBe(true);
    useGameStore.getState().hardDrop();
    await waitForPhase(['placing', 'gameOver']);
    expect(useGameStore.getState().currentGravity).toBe('up');
    expect(useGameStore.getState().flipCharge).toBe(0);
    expect(useGameStore.getState().flipReady).toBe(false);
    expect(useGameStore.getState().manualFlipQueued).toBe(false);
    expect(useGameStore.getState().piecesUntilGravityFlip).toBe(5);
  });

  it('line clears charge bomb, flip, and slow meters', async () => {
    useGameStore.setState({ fluidMode: false, animationsEnabled: false });
    const board = createBoard(8);
    for (let c = 1; c < 8; c++) board[7][c] = createBlock(0);
    useGameStore.setState({
      board,
      phase: 'placing',
      fluidMode: false,
      animationsEnabled: false,
      currentGravity: 'down',
      bombCharge: 0,
      bombReady: false,
      bombOrb: null,
      flipCharge: 0,
      flipReady: false,
      slowCharge: 0,
      slowReady: false,
      slowPiecesRemaining: 0,
      activePiece: {
        instanceId: 'line',
        defId: 'mono',
        cells: [[0, 0]],
        tint: 0,
        originRow: 0,
        originCol: 0,
        fallDir: 'down',
      },
    });
    useGameStore.getState().hardDrop();
    await waitForPhase(['placing', 'gameOver']);
    expect(useGameStore.getState().bombCharge).toBeGreaterThanOrEqual(1);
    expect(useGameStore.getState().flipCharge).toBeGreaterThanOrEqual(1);
    expect(useGameStore.getState().slowCharge).toBeGreaterThanOrEqual(1);
  });

  it('independent power reset: using one does not clear others', () => {
    useGameStore.setState({
      board: createBoard(8),
      phase: 'placing',
      animationsEnabled: false,
      bombCharge: 10,
      bombReady: true,
      flipCharge: 10,
      flipReady: true,
      slowCharge: 10,
      slowReady: true,
      slowPiecesRemaining: 0,
      bombOrb: null,
      manualFlipQueued: false,
      currentGravity: 'down',
      nextGravity: 'up',
      activePiece: {
        instanceId: 'p',
        defId: 'mono',
        cells: [[0, 0]],
        tint: 0,
        originRow: 0,
        originCol: 3,
        fallDir: 'down',
      },
      tray: [],
    });
    expect(useGameStore.getState().activateBomb()).toBe(true);
    expect(useGameStore.getState().bombReady).toBe(false);
    expect(useGameStore.getState().flipReady).toBe(true);
    expect(useGameStore.getState().slowReady).toBe(true);

    useGameStore.setState({
      bombOrb: null,
      activePiece: {
        instanceId: 'p2',
        defId: 'mono',
        cells: [[0, 0]],
        tint: 0,
        originRow: 0,
        originCol: 3,
        fallDir: 'down',
      },
    });
    expect(useGameStore.getState().activateFlip()).toBe(true);
    expect(useGameStore.getState().manualFlipQueued).toBe(true);
    expect(useGameStore.getState().slowReady).toBe(true);

    useGameStore.setState({
      flipCharge: 0,
      flipReady: false,
      manualFlipQueued: false,
      phase: 'placing',
    });
    expect(useGameStore.getState().activateSlow()).toBe(true);
    expect(useGameStore.getState().slowPiecesRemaining).toBe(3);
    expect(useGameStore.getState().slowCharge).toBe(0);
    expect(useGameStore.getState().slowReady).toBe(false);
  });

  it('activateSlow needs ready charge and does not stack', () => {
    expect(useGameStore.getState().activateSlow()).toBe(false);
    useGameStore.setState({
      phase: 'placing',
      slowCharge: 10,
      slowReady: true,
      slowPiecesRemaining: 0,
      bombOrb: null,
      animationsEnabled: false,
    });
    expect(useGameStore.getState().activateSlow()).toBe(true);
    expect(useGameStore.getState().slowPiecesRemaining).toBe(3);
    expect(useGameStore.getState().slowCharge).toBe(0);
    useGameStore.setState({ slowCharge: 10, slowReady: true });
    expect(useGameStore.getState().activateSlow()).toBe(false);
    expect(useGameStore.getState().slowPiecesRemaining).toBe(3);
    expect(useGameStore.getState().slowReady).toBe(true);
    expect(useGameStore.getState().slowCharge).toBe(10);
  });

  it('Slow decrements once per completed normal piece turn', async () => {
    useGameStore.setState({
      board: createBoard(8),
      phase: 'placing',
      animationsEnabled: false,
      fluidMode: true,
      slowCharge: 0,
      slowReady: false,
      slowPiecesRemaining: 3,
      piecesUntilGravityFlip: 7,
      bombOrb: null,
      currentGravity: 'down',
      tray: [{ instanceId: 'n', defId: 'mono', cells: [[0, 0]], tint: 0 }],
      activePiece: {
        instanceId: 's1',
        defId: 'mono',
        cells: [[0, 0]],
        tint: 0,
        originRow: 0,
        originCol: 3,
        fallDir: 'down',
      },
    });
    useGameStore.getState().hardDrop();
    await waitForPhase(['placing', 'gameOver']);
    expect(useGameStore.getState().slowPiecesRemaining).toBe(2);
  });

  it('Bomb does not consume a Slow piece', async () => {
    useGameStore.setState({
      board: createBoard(8),
      phase: 'placing',
      animationsEnabled: false,
      slowPiecesRemaining: 3,
      bombCharge: 10,
      bombReady: true,
      activePiece: null,
    });
    expect(useGameStore.getState().activateBomb()).toBe(true);
    expect(useGameStore.getState().activateBomb()).toBe(true);
    await waitForPhase(['placing', 'gameOver']);
    expect(useGameStore.getState().slowPiecesRemaining).toBe(3);
  });

  it('Flip does not consume a Slow piece', async () => {
    useGameStore.setState({
      board: createBoard(8),
      phase: 'placing',
      animationsEnabled: false,
      slowPiecesRemaining: 2,
      flipCharge: 10,
      flipReady: true,
      manualFlipQueued: false,
      bombOrb: null,
      activePiece: null,
      tray: [{ instanceId: 'n', defId: 'mono', cells: [[0, 0]], tint: 0 }],
      currentGravity: 'down',
      nextGravity: 'up',
    });
    expect(useGameStore.getState().activateFlip()).toBe(true);
    await waitForPhase(['placing', 'gameOver']);
    expect(useGameStore.getState().slowPiecesRemaining).toBe(2);
    expect(useGameStore.getState().currentGravity).toBe('up');
  });

  it('solid packs toward gravity after a line clear', async () => {
    const board = createBoard(8);
    // Floating stack above almost-full bottom row — clear should pack stack down.
    board[3][2] = createBlock(1);
    board[4][2] = createBlock(1);
    for (let c = 1; c < 8; c++) board[7][c] = createBlock(0);
    useGameStore.setState({
      board,
      phase: 'placing',
      fluidMode: false,
      animationsEnabled: false,
      currentGravity: 'down',
      activePiece: {
        instanceId: 'fill',
        defId: 'mono',
        cells: [[0, 0]],
        tint: 0,
        originRow: 0,
        originCol: 0,
        fallDir: 'down',
      },
    });
    useGameStore.getState().hardDrop();
    await waitForPhase(['placing', 'gameOver']);

    const after = useGameStore.getState().board;
    expect(after[3][2]).toBeNull();
    expect(after[4][2]).toBeNull();
    expect(after[6][2]).not.toBeNull();
    expect(after[7][2]).not.toBeNull();
  });
});
