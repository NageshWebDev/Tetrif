import { create } from 'zustand';
import {
  playBomb,
  playGravityFlip,
  playLineClear,
  playPerfectClear,
  playPieceLock,
  playPowerReady,
  playSound,
  setMuted as setAudioMuted,
  setVolume as setAudioVolume,
  unlockAudio,
} from '../audio/audio';
import { syncMusic } from '../audio/music';
import {
  addBombCharge,
  addFlipCharge,
  addSlowCharge,
  anyPowerBecameReady,
  applyGravity,
  BOMB_BOUNDARY_MS,
  GRAVITY_FLIP_MS,
  LINE_CLEAR_MS,
  boardToMatrix,
  bombAtGravityBoundary,
  bombHardDropOrigin,
  BOMB_MAX,
  FLIP_MAX,
  SLOW_MAX,
  SLOW_PIECE_COUNT,
  calculateScore,
  canPlacePiece,
  canSpawnAny,
  clearCallout,
  clearCompletedLines,
  clearIntensityFromRows,
  cloneBoard,
  countLines,
  countOccupied,
  createBoardForPreset,
  createBlock,
  createBombOrb,
  DEFAULT_BOARD_PRESET,
  explodeAt,
  fallDirectionOrDefault,
  findClearableLines,
  findCompletedLines,
  findSpawnOrigin,
  flipGravity,
  formatScoreDelta,
  fullMeterRewards,
  generatePieceSet,
  isBoardEmpty,
  perfectClearBonus,
  PERFECT_CLEAR_CALLOUT,
  getNextGravityInterval,
  gravityDestinations,
  hardDropOrigin,
  hasCrushDeath,
  isBoardPresetId,
  isBombReady,
  isFlipReady,
  isSlowReady,
  levelFromLines,
  maxTravelDistance,
  occupancyRatio,
  placePiece,
  pieceFromDefId,
  randomFillBoard,
  resolveCascadesFromBoard,
  tryBombFallStep,
  tryBombSlide,
  tryFallStep,
  tryRotate,
  trySlide,
  ghostLandingCells,
  type ActivePiece,
  type Board,
  type BoardPresetId,
  type BombOrb,
  type CompletedLines,
  type DebugStats,
  type GamePhase,
  type GravityDirection,
  type RotateDir,
  type TrayPiece,
} from '../game';

const MUTE_KEY = 'gravity-grid-muted';
const VOLUME_KEY = 'tetrif-sfx-volume';
const MUSIC_VOLUME_KEY = 'tetrif-music-volume';
const PRESET_KEY = 'tetrif-board-preset';
const GRID_KEY = 'gravity-grid-size';
const FLUID_KEY = 'gravity-grid-fluid';
const BLITZ_KEY = 'gravity-grid-blitz';
const DEFAULT_SFX_VOLUME = 0.7;
const DEFAULT_MUSIC_VOLUME = 0.45;

let turnEpoch = 0;
/** Slightly stronger gravity whoosh when Flip power triggers the flip. */
let gravityFlipAccent = false;

function bestKey(preset: BoardPresetId): string {
  return `tetrif-best-${preset}`;
}

function loadBest(preset: BoardPresetId): number {
  try {
    const keyed = Number(localStorage.getItem(bestKey(preset)) || 0) || 0;
    if (keyed > 0) return keyed;
    const legacy = Number(localStorage.getItem('gravity-grid-best') || 0) || 0;
    return legacy;
  } catch {
    return 0;
  }
}

function saveBest(preset: BoardPresetId, n: number): void {
  try {
    localStorage.setItem(bestKey(preset), String(n));
  } catch {
    /* ignore */
  }
}

function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function loadSfxVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_KEY);
    if (raw == null) return DEFAULT_SFX_VOLUME;
    const n = Number(raw);
    if (!Number.isFinite(n)) return DEFAULT_SFX_VOLUME;
    return Math.max(0, Math.min(1, n));
  } catch {
    return DEFAULT_SFX_VOLUME;
  }
}

function saveSfxVolume(v: number): void {
  try {
    localStorage.setItem(VOLUME_KEY, String(v));
  } catch {
    /* ignore */
  }
}

function loadMusicVolume(): number {
  try {
    const raw = localStorage.getItem(MUSIC_VOLUME_KEY);
    if (raw == null) return DEFAULT_MUSIC_VOLUME;
    const n = Number(raw);
    if (!Number.isFinite(n)) return DEFAULT_MUSIC_VOLUME;
    return Math.max(0, Math.min(1, n));
  } catch {
    return DEFAULT_MUSIC_VOLUME;
  }
}

function saveMusicVolume(v: number): void {
  try {
    localStorage.setItem(MUSIC_VOLUME_KEY, String(v));
  } catch {
    /* ignore */
  }
}

function loadBoardPreset(): BoardPresetId {
  try {
    const raw = localStorage.getItem(PRESET_KEY);
    if (isBoardPresetId(raw)) return raw;
    const n = Number(localStorage.getItem(GRID_KEY));
    if (n === 8) return 'classic';
    if (n === 6) return 'quick';
    if (n === 10 || n === 12 || n === 16) return 'pro';
  } catch {
    /* ignore */
  }
  return DEFAULT_BOARD_PRESET;
}

function saveBoardPreset(id: BoardPresetId): void {
  try {
    localStorage.setItem(PRESET_KEY, id);
  } catch {
    /* ignore */
  }
}

function loadFlag(key: string, fallback: boolean): boolean {
  try {
    const v = localStorage.getItem(key);
    if (v === null) return fallback;
    return v === '1';
  } catch {
    return fallback;
  }
}

function saveFlag(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, value ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export type GravityAnim = {
  from: Board;
  to: Board;
  direction: GravityDirection;
  durationMs: number;
};

export type ClearAnim = {
  board: Board;
  lines: CompletedLines;
  durationMs: number;
  /** Visual intensity 1–4 from lines cleared this step. */
  intensity: number;
};

export type ExplodeAnim = {
  board: Board;
  cells: Array<{ row: number; col: number }>;
  durationMs: number;
};

export type BoardFlipAnim = {
  direction: GravityDirection;
  durationMs: number;
};

export type FloatingFeedback = {
  id: number;
  text: string;
} | null;

function bombStateFromCharge(charge: number): {
  bombCharge: number;
  bombReady: boolean;
} {
  const bombCharge = Math.max(0, Math.min(BOMB_MAX, charge));
  return { bombCharge, bombReady: isBombReady(bombCharge) };
}

function flipStateFromCharge(charge: number): {
  flipCharge: number;
  flipReady: boolean;
} {
  const flipCharge = Math.max(0, Math.min(FLIP_MAX, charge));
  return { flipCharge, flipReady: isFlipReady(flipCharge) };
}

function slowStateFromCharge(charge: number): {
  slowCharge: number;
  slowReady: boolean;
} {
  const slowCharge = Math.max(0, Math.min(SLOW_MAX, charge));
  return { slowCharge, slowReady: isSlowReady(slowCharge) };
}

function chargeMetersFromLines(
  bombCharge: number,
  flipCharge: number,
  slowCharge: number,
  lines: number,
) {
  return {
    ...bombStateFromCharge(addBombCharge(bombCharge, lines)),
    ...flipStateFromCharge(addFlipCharge(flipCharge, lines)),
    ...slowStateFromCharge(addSlowCharge(slowCharge, lines)),
  };
}

/** Apply meter charge and play one combined READY cue if any meter newly ready. */
function applyMeterCharge(
  get: () => GameStore,
  set: (partial: Partial<GameStore>) => void,
  lines: number,
  extra: Partial<GameStore> = {},
): void {
  const prev = get();
  const meters = chargeMetersFromLines(
    prev.bombCharge,
    prev.flipCharge,
    prev.slowCharge,
    lines,
  );
  set({ ...extra, ...meters });
  if (
    anyPowerBecameReady(
      {
        bombReady: prev.bombReady,
        flipReady: prev.flipReady,
        slowReady: prev.slowReady,
      },
      meters,
    )
  ) {
    playPowerReady();
  }
}

type GameStore = {
  board: Board;
  tray: TrayPiece[];
  activePiece: ActivePiece | null;
  lastDroppedId: string | null;
  nextPieceId: string | null;
  selectedId: string | null;
  phase: GamePhase;
  phaseBeforePause: GamePhase | null;
  /** Options dialog open (game is paused underneath). */
  settingsOpen: boolean;
  /** Top-level shell: attract/landing vs active play. */
  appScreen: 'landing' | 'game';
  score: number;
  best: number;
  /** Rectangular board preset (Quick / Classic / Pro). */
  boardPreset: BoardPresetId;
  /** Fluid: pack every lock. Solid: stay put until a clear (and pack then). */
  fluidMode: boolean;
  /** Blitz: faster fall speed only. */
  blitzMode: boolean;
  /** Bomb meter 0–10; full charge enables deploy. */
  bombCharge: number;
  bombReady: boolean;
  /** Active single-cell bomb orb (null when not deployed). */
  bombOrb: BombOrb | null;
  /** Auto-detonate deadline while bomb sits on gravity edge. */
  bombBoundaryEndsAt: number | null;
  pausedBombBoundaryRemaining: number | null;
  /** Flip meter 0–10; full charge enables manual gravity flip (K). */
  flipCharge: number;
  flipReady: boolean;
  /** Queued manual flip while a piece is still falling (one max). */
  manualFlipQueued: boolean;
  /** Slow meter 0–10; full charge enables half-speed for next 3 pieces. */
  slowCharge: number;
  slowReady: boolean;
  /** Normal tetromino turns remaining under Slow (0 = inactive). */
  slowPiecesRemaining: number;
  /** Difficulty; rises with lines cleared (not gravity flips). */
  level: number;
  /** Sticky gravity used for packing and next piece fall. */
  currentGravity: GravityDirection;
  /** Opposite of currentGravity (always the next flip direction). */
  nextGravity: GravityDirection;
  /**
   * Completed normal piece turns remaining before the next gravity flip.
   * Hidden from players in production; shown in DEV debug only.
   */
  piecesUntilGravityFlip: number;
  /** Alias of last applied pack direction (debug / UI). */
  lastGravity: GravityDirection | null;
  gravityFlash: GravityDirection | null;
  gravityPress: GravityDirection | null;
  muted: boolean;
  /** SFX volume 0–1 (persisted). Mute overrides playback independently. */
  sfxVolume: number;
  /** Music volume 0–1 (persisted). Mute overrides playback independently. */
  musicVolume: number;
  animationsEnabled: boolean;
  taughtCrush: boolean;
  taughtPlace: boolean;
  gravityDoneOnce: boolean;
  /** Seconds left on the resume countdown; unused — resume is instant. */
  resumeCountdown: number | null;
  hoverCell: { row: number; col: number } | null;
  gravityAnim: GravityAnim | null;
  boardFlip: BoardFlipAnim | null;
  clearAnim: ClearAnim | null;
  explodeAnim: ExplodeAnim | null;
  comboFlash: string | null;
  feedback: FloatingFeedback;
  boardShake: boolean;
  debugOpen: boolean;
  debugStats: DebugStats;
  showMatrix: boolean;

  init: (opts?: { deferSpawnMs?: number }) => void;
  /** Leave landing and begin a fresh run. */
  startGame: () => void;
  /** Return to the title / landing screen. */
  goToLanding: () => void;
  dropNextPiece: () => boolean;
  slideActive: (sign: -1 | 1) => boolean;
  rotateActive: (dir: RotateDir) => boolean;
  tickFall: () => boolean;
  hardDrop: () => boolean;
  selectPiece: (id: string) => void;
  setHoverCell: (cell: { row: number; col: number } | null) => void;
  placeAt: (row: number, col: number) => boolean;
  /** Flip gravity (UP↔DOWN), resolve Fluid/Solid effects, then spawn. */
  rotateGravity: () => void;
  toggleMute: () => void;
  setSfxVolume: (volume: number) => void;
  setMusicVolume: (volume: number) => void;
  togglePause: () => void;
  /** Pause (if needed) and open the options dialog. */
  openSettings: () => void;
  /** Close options; keep paused unless `andResume` resumes immediately. */
  closeSettings: (andResume?: boolean) => void;
  /** Resume play immediately from paused. */
  resume: () => void;
  /** @deprecated Resume is instant; kept for callers/tests. */
  tickResumeCountdown: () => void;
  restart: () => void;
  /** Change board preset and start a fresh run. */
  setBoardPreset: (id: BoardPresetId) => void;
  toggleFluidMode: () => void;
  /** Set Fluid/Solid explicitly (used by landing PLAY / PLAIN). */
  setFluidMode: (fluid: boolean) => void;
  toggleBlitzMode: () => void;
  /** J: deploy bomb when ready, or detonate while bomb is active. */
  activateBomb: () => boolean;
  /** K: flip gravity when ready (queue if a piece is falling). */
  activateFlip: () => boolean;
  /** L: activate Slow when ready (next 3 pieces at half fall speed). */
  activateSlow: () => boolean;
  /** Debug: max-charge Bomb, Flip, and Slow. */
  debugChargeAllPowers: () => void;
  setGravityPress: (dir: GravityDirection | null) => void;

  toggleDebug: () => void;
  debugResetBoard: () => void;
  debugEmptyBoard: () => void;
  debugRandomFill: () => void;
  debugSetPieces: (defIds: string[]) => void;
  debugToggleCell: (row: number, col: number) => void;
  debugForceGravity: (dir: GravityDirection) => void;
  debugTriggerClear: () => void;
  debugAdjustScore: (delta: number) => void;
  debugToggleAnimations: () => void;
  debugSimulateGameOver: () => void;
  debugToggleMatrix: () => void;
  getBoardMatrix: () => number[][];
};

function freshStats(): DebugStats {
  return {
    turns: 0,
    gravityHistory: [],
    consecutiveSameGravity: 0,
    totalLinesCleared: 0,
    totalCascades: 0,
    occupancySamples: [],
  };
}

function gravityDuration(board: Board, dir: GravityDirection, enabled: boolean): number {
  if (!enabled) return 0;
  const dist = maxTravelDistance(board, dir);
  if (dist === 0) return 80;
  return Math.min(350, Math.max(200, 160 + dist * 28));
}

let feedbackSeq = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Pause-aware delay: frozen while paused/resuming; aborted on game over. */
async function wait(ms: number): Promise<void> {
  if (ms <= 0) return;
  const step = 50;
  let left = ms;
  while (left > 0) {
    await sleep(Math.min(step, left));
    const s = useGameStore.getState();
    if (s.phase === 'gameOver' || s.appScreen !== 'game') return;
    if (s.phase === 'paused' || s.phase === 'resuming') continue;
    left -= step;
  }
}

export const useGameStore = create<GameStore>((set, get) => {
  const pushMusic = () => {
    const s = get();
    const payload = {
      mode: s.fluidMode ? ('fluid' as const) : ('solid' as const),
      volume: s.musicVolume,
      muted: s.muted,
    };
    if (s.appScreen !== 'game' || s.phase === 'gameOver') {
      syncMusic({ ...payload, status: 'stop' });
      return;
    }
    if (s.phase === 'paused' || s.phase === 'resuming') {
      syncMusic({ ...payload, status: 'pause' });
      return;
    }
    syncMusic({ ...payload, status: 'play' });
  };

  const endRun = (board: Board, score: number, extra: Record<string, unknown> = {}) => {
    const state = get();
    const best = Math.max(state.best, score);
    if (score > state.best) {
      saveBest(state.boardPreset, best);
      playSound('highScore');
    } else {
      playSound('gameOver');
    }
    set({
      board,
      phase: 'gameOver',
      score,
      best,
      activePiece: null,
      selectedId: null,
      lastDroppedId: null,
      gravityAnim: null,
      clearAnim: null,
      explodeAnim: null,
      comboFlash: null,
      bombOrb: null,
      bombBoundaryEndsAt: null,
      pausedBombBoundaryRemaining: null,
      manualFlipQueued: false,
      ...extra,
    });
    pushMusic();
  };

  /**
   * True when the in-flight board resolution came from a normal tetromino lock.
   * Powers (Bomb/Flip/Slow) and gravity-flip cascades leave this false.
   */
  let resolveCountsAsPieceTurn = false;

  const lockActivePiece = () => {
    const state = get();
    const active = state.activePiece;
    if (!active || state.phase !== 'placing') return false;
    if (state.bombOrb) return false;
    if (!canPlacePiece(state.board, active.cells, active.originRow, active.originCol)) {
      return false;
    }

    unlockAudio();
    let board = placePiece(
      state.board,
      active.cells,
      active.originRow,
      active.originCol,
      active.tint,
    );

    const epoch = turnEpoch;
    const packDir = state.currentGravity;

    // Lock tick only when no simultaneous solid-mode clear (clear SFX dominates).
    if (state.fluidMode) {
      playPieceLock();
    } else {
      const pending = findClearableLines(board, packDir);
      if (countLines(pending) === 0) playPieceLock();
    }

    const hist = state.debugStats.gravityHistory;
    const prevDir = hist.length ? hist[hist.length - 1] : null;
    const consecutive =
      prevDir === packDir ? state.debugStats.consecutiveSameGravity + 1 : 1;

    set({
      board,
      activePiece: null,
      selectedId: null,
      hoverCell: null,
      lastDroppedId: active.instanceId,
      nextPieceId: state.tray[0]?.instanceId ?? null,
      taughtPlace: false,
      lastGravity: packDir,
      debugStats: {
        ...state.debugStats,
        turns: state.debugStats.turns + 1,
        gravityHistory: [...hist, packDir],
        consecutiveSameGravity: consecutive,
      },
    });

    resolveCountsAsPieceTurn = true;
    void (async () => {
      await resolveBoardAfterLock(board, packDir, epoch);
    })();

    return true;
  };

  /** After board is stable: maybe complete a piece-turn (decrement/flip), then spawn. */
  const afterBoardStable = (board: Board, epoch: number) => {
    if (epoch !== turnEpoch) return;

    const countTurn = resolveCountsAsPieceTurn;
    resolveCountsAsPieceTurn = false;
    const queuedManual = get().manualFlipQueued;

    if (countTurn) {
      const remaining = Math.max(0, get().piecesUntilGravityFlip - 1);
      const slowLeft = get().slowPiecesRemaining;
      const nextSlow = slowLeft > 0 ? slowLeft - 1 : 0;
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log(`[Gravity] turn complete: ${remaining} remaining`);
      }

      // Queued manual flip + auto counter=0 → one flip (manual wins, consume charge).
      if (remaining <= 0 || queuedManual) {
        set({
          board,
          activePiece: null,
          selectedId: null,
          hoverCell: null,
          gravityAnim: null,
          clearAnim: null,
          explodeAnim: null,
          comboFlash: null,
          piecesUntilGravityFlip: 0,
          slowPiecesRemaining: nextSlow,
          phase: 'placing',
          boardFlip: null,
          ...(queuedManual
            ? { flipCharge: 0, flipReady: false, manualFlipQueued: false }
            : {}),
        });
        if (queuedManual) gravityFlipAccent = true;
        get().rotateGravity();
        return;
      }

      set({ piecesUntilGravityFlip: remaining, slowPiecesRemaining: nextSlow });
    } else if (queuedManual) {
      set({
        board,
        activePiece: null,
        selectedId: null,
        hoverCell: null,
        gravityAnim: null,
        clearAnim: null,
        explodeAnim: null,
        comboFlash: null,
        phase: 'placing',
        boardFlip: null,
        flipCharge: 0,
        flipReady: false,
        manualFlipQueued: false,
      });
      gravityFlipAccent = true;
      get().rotateGravity();
      return;
    }

    finishTurn(board, epoch);
  };

  const detonateBombOrb = (): boolean => {
    const state = get();
    const orb = state.bombOrb;
    if (!orb || state.phase !== 'placing') return false;

    const epoch = turnEpoch;
    const packDir = state.currentGravity;
    const workingBoard = state.board;
    const { board: exploded, clearedCells } = explodeAt(workingBoard, orb.row, orb.col);

    set({
      bombOrb: null,
      bombBoundaryEndsAt: null,
      pausedBombBoundaryRemaining: null,
      activePiece: null,
      selectedId: null,
      hoverCell: null,
    });

    void (async () => {
      const { animationsEnabled } = get();
      const explodeMs = animationsEnabled ? 280 : 0;
      set({
        phase: 'clearing',
        board: workingBoard,
        explodeAnim: {
          board: workingBoard,
          cells: clearedCells,
          durationMs: explodeMs,
        },
        boardShake: true,
        comboFlash: 'BOOM',
      });
      playBomb();
      if (explodeMs > 0) await wait(explodeMs);
      if (epoch !== turnEpoch) return;

      set({
        board: exploded,
        explodeAnim: null,
        boardShake: false,
        comboFlash: null,
      });
      // Bomb always packs afterward — floating leftovers after a blast should fall.
      await resolveBoardAfterLock(exploded, packDir, epoch, true);
    })();

    return true;
  };

  /** Shared Fluid/Solid resolution after a piece lock, bomb, or flip. */
  const resolveBoardAfterLock = async (
    board: Board,
    packDir: GravityDirection,
    epoch: number,
    forcePack = false,
  ) => {
    let working = board;
    const latest = get();
    // Solid: stay put on normal locks unless a line clears.
    // forcePack (bomb): always settle floating cells toward gravity.
    if (!latest.fluidMode && !forcePack) {
      if (hasCrushDeath(working, packDir)) {
        endRun(working, latest.score, { gravityDoneOnce: true });
        return;
      }

      const lines = findClearableLines(working, packDir);
      const n = countLines(lines);
      if (n === 0) {
        set({ gravityFlash: null, gravityPress: null });
        afterBoardStable(working, epoch);
        return;
      }

      const { animationsEnabled } = latest;
      const clearMs = animationsEnabled ? LINE_CLEAR_MS : 0;
      const intensity = clearIntensityFromRows(n);
      const gained = calculateScore(n, 0, latest.level);
      feedbackSeq += 1;
      set({
        phase: 'clearing',
        clearAnim: { board: working, lines, durationMs: clearMs, intensity },
        comboFlash: clearCallout(n, 0),
        feedback: { id: feedbackSeq, text: formatScoreDelta(gained) },
        boardShake: intensity >= 4,
      });
      playLineClear(n, 0);
      if (clearMs > 0) await wait(clearMs);
      if (epoch !== turnEpoch) return;

      const cleared = clearCompletedLines(working, lines);
      const score = latest.score + gained;
      const stats = { ...get().debugStats };
      stats.totalLinesCleared += n;
      applyMeterCharge(get, set, n, {
        clearAnim: null,
        board: cleared,
        score,
        debugStats: stats,
        level: Math.min(99, levelFromLines(stats.totalLinesCleared)),
        boardShake: false,
      });

      const packed = applyGravity(cleared, packDir);
      const packMs = gravityDuration(cleared, packDir, get().animationsEnabled);
      set({
        phase: 'animatingGravity',
        gravityAnim: {
          from: cleared,
          to: packed,
          direction: packDir,
          durationMs: packMs,
        },
      });
      if (packMs > 0) {
        playSound('slide');
        await wait(packMs);
      }
      if (epoch !== turnEpoch) return;

      set({
        board: packed,
        gravityAnim: null,
        gravityFlash: null,
        gravityPress: null,
      });
      await runCascadeLoop(packed, packDir, score, epoch, n);
      return;
    }

    const { animationsEnabled } = get();
    const from = working;
    const to = applyGravity(from, packDir);
    const durationMs = gravityDuration(from, packDir, animationsEnabled);

    set({
      phase: 'animatingGravity',
      gravityAnim: { from, to, direction: packDir, durationMs },
    });
    if (durationMs > 0) {
      playSound('slide');
      await wait(durationMs);
    }
    if (epoch !== turnEpoch) return;

    set({
      board: to,
      gravityAnim: null,
      gravityFlash: null,
      gravityPress: null,
    });
    await runCascadeLoop(to, packDir, get().score, epoch);
  };

  const spawnActivePiece = (): boolean => {
    const state = get();
    let tray = state.tray;
    if (tray.length === 0) {
      tray = generatePieceSet(3);
      playSound('refill');
    }

    const fallDir = fallDirectionOrDefault(state.currentGravity);
    const piece = tray.find((p) => findSpawnOrigin(state.board, p.cells, fallDir));
    if (!piece) return false;

    const origin = findSpawnOrigin(state.board, piece.cells, fallDir);
    if (!origin) return false;

    const [originRow, originCol] = origin;
    let nextTray = tray.filter((p) => p.instanceId !== piece.instanceId);
    // Keep a preview ready — refill as soon as the bag empties.
    if (nextTray.length === 0) {
      nextTray = generatePieceSet(3);
      playSound('refill');
    }

    set({
      tray: nextTray,
      activePiece: {
        instanceId: piece.instanceId,
        defId: piece.defId,
        cells: piece.cells,
        tint: piece.tint,
        originRow,
        originCol,
        fallDir,
      },
      selectedId: piece.instanceId,
      nextPieceId: nextTray[0]?.instanceId ?? null,
      phase: 'placing',
      hoverCell: null,
    });
    return true;
  };

  const finishTurn = (board: Board, epoch: number) => {
    if (epoch !== turnEpoch) return;
    const state = get();

    let tray = state.tray;
    if (tray.length === 0) {
      tray = generatePieceSet(3);
      playSound('refill');
    }

    const stats = { ...state.debugStats };
    stats.occupancySamples = [...stats.occupancySamples, occupancyRatio(board)].slice(-50);

    const fallDir = fallDirectionOrDefault(state.currentGravity);
    if (!canSpawnAny(board, tray, fallDir)) {
      endRun(board, state.score, {
        tray,
        debugStats: stats,
        gravityDoneOnce: true,
      });
      return;
    }

    set({
      board,
      tray,
      activePiece: null,
      selectedId: null,
      nextPieceId: tray[0]?.instanceId ?? null,
      gravityAnim: null,
      clearAnim: null,
      explodeAnim: null,
      comboFlash: null,
      hoverCell: null,
      debugStats: stats,
      gravityDoneOnce: true,
      phase: 'placing',
    });

    if (!spawnActivePiece()) {
      endRun(board, get().score, {
        tray: get().tray,
        debugStats: stats,
        gravityDoneOnce: true,
      });
    }
  };

  const runCascadeLoop = async (
    boardAfterGravity: Board,
    direction: GravityDirection,
    scoreStart: number,
    epoch: number,
    initialLinesCleared = 0,
  ) => {
    const { animationsEnabled } = get();
    const result = resolveCascadesFromBoard(boardAfterGravity, direction, get().level);
    let board = boardAfterGravity;
    let score = scoreStart;
    let cascadeIdx = 0;

    for (const step of result.steps) {
      if (epoch !== turnEpoch) return;

      const clearMs = animationsEnabled ? LINE_CLEAR_MS : 0;
      const n = step.linesCleared;
      const intensity = clearIntensityFromRows(n);
      const gained = calculateScore(n, cascadeIdx, get().level);
      feedbackSeq += 1;
      set({
        phase: 'clearing',
        board,
        clearAnim: { board, lines: step.lines, durationMs: clearMs, intensity },
        comboFlash: clearCallout(n, cascadeIdx),
        feedback: { id: feedbackSeq, text: formatScoreDelta(gained) },
        boardShake: intensity >= 4 || (cascadeIdx >= 2 && n >= 2),
      });
      playLineClear(n, cascadeIdx);

      if (clearMs > 0) await wait(clearMs);
      if (epoch !== turnEpoch) return;

      score += gained;
      applyMeterCharge(get, set, n, {
        clearAnim: null,
        board: step.boardAfterClear,
        score,
        boardShake: false,
      });

      const gMs = gravityDuration(step.boardAfterClear, direction, animationsEnabled);
      set({
        phase: 'animatingGravity',
        gravityAnim: {
          from: step.boardAfterClear,
          to: step.boardAfterGravity,
          direction,
          durationMs: gMs,
        },
      });
      if (gMs > 0) {
        playSound('slide');
        await wait(gMs);
      }
      if (epoch !== turnEpoch) return;

      board = step.boardAfterGravity;
      set({ board, gravityAnim: null, boardShake: false });
      cascadeIdx += 1;
    }

    if (epoch !== turnEpoch) return;

    const prev = get().debugStats;
    const totalLinesCleared = prev.totalLinesCleared + result.totalLines;
    const level = Math.min(99, levelFromLines(totalLinesCleared));
    let finalScore = score;
    const linesThisResolution = initialLinesCleared + result.totalLines;
    const perfect = isBoardEmpty(board) && linesThisResolution > 0;

    if (perfect) {
      const bonus = perfectClearBonus(board, level);
      finalScore += bonus;
      feedbackSeq += 1;
      set({
        score: finalScore,
        level,
        debugStats: {
          ...prev,
          totalLinesCleared,
          totalCascades: prev.totalCascades + Math.max(0, result.cascadeCount - 1),
        },
        ...fullMeterRewards(),
        comboFlash: PERFECT_CLEAR_CALLOUT,
        feedback: { id: feedbackSeq, text: formatScoreDelta(bonus) },
        boardShake: true,
      });
      playPerfectClear();
    } else {
      set({
        score: finalScore,
        level,
        debugStats: {
          ...prev,
          totalLinesCleared,
          totalCascades: prev.totalCascades + Math.max(0, result.cascadeCount - 1),
        },
        comboFlash: null,
        feedback: null,
      });
    }

    if (result.crushed) {
      endRun(result.board, finalScore, { gravityDoneOnce: true });
      return;
    }

    afterBoardStable(board, epoch);
  };

  return {
    board: createBoardForPreset(loadBoardPreset()),
    tray: [],
    activePiece: null,
    lastDroppedId: null,
    nextPieceId: null,
    selectedId: null,
    phase: 'placing',
    phaseBeforePause: null,
    settingsOpen: false,
    appScreen: 'landing',
    score: 0,
    best: 0,
    boardPreset: loadBoardPreset(),
    fluidMode: loadFlag(FLUID_KEY, false),
    blitzMode: loadFlag(BLITZ_KEY, false),
    bombCharge: 0,
    bombReady: false,
    bombOrb: null,
    bombBoundaryEndsAt: null,
    pausedBombBoundaryRemaining: null,
    flipCharge: 0,
    flipReady: false,
    manualFlipQueued: false,
    slowCharge: 0,
    slowReady: false,
    slowPiecesRemaining: 0,
    level: 1,
    currentGravity: 'down',
    nextGravity: 'up',
    piecesUntilGravityFlip: getNextGravityInterval(),
    lastGravity: 'down',
    gravityFlash: null,
    gravityPress: null,
    muted: false,
    sfxVolume: DEFAULT_SFX_VOLUME,
    musicVolume: loadMusicVolume(),
    animationsEnabled: true,
    taughtCrush: true,
    taughtPlace: true,
    gravityDoneOnce: false,
    resumeCountdown: null,
    hoverCell: null,
    gravityAnim: null,
    boardFlip: null,
    clearAnim: null,
    explodeAnim: null,
    comboFlash: null,
    feedback: null,
    boardShake: false,
    debugOpen: false,
    debugStats: freshStats(),
    showMatrix: false,

    init: (opts) => {
      turnEpoch += 1;
      const muted = loadMuted();
      const sfxVolume = loadSfxVolume();
      const musicVolume = loadMusicVolume();
      setAudioMuted(muted);
      setAudioVolume(sfxVolume);
      const boardPreset = get().boardPreset || loadBoardPreset();
      const keepSettings = get().settingsOpen;
      const deferSpawnMs = opts?.deferSpawnMs ?? 0;
      const empty = createBoardForPreset(boardPreset);
      const tray = generatePieceSet(3);
      const epoch = turnEpoch;
      set({
        board: empty,
        tray,
        activePiece: null,
        selectedId: null,
        lastDroppedId: null,
        nextPieceId: tray[0]?.instanceId ?? null,
        phase: keepSettings ? 'paused' : 'placing',
        phaseBeforePause: keepSettings ? 'placing' : null,
        settingsOpen: keepSettings,
        score: 0,
        best: loadBest(boardPreset),
        boardPreset,
        fluidMode: get().fluidMode,
        blitzMode: get().blitzMode,
        bombCharge: 0,
        bombReady: false,
        bombOrb: null,
        bombBoundaryEndsAt: null,
        pausedBombBoundaryRemaining: null,
        flipCharge: 0,
        flipReady: false,
        manualFlipQueued: false,
        slowCharge: 0,
        slowReady: false,
        slowPiecesRemaining: 0,
        level: 1,
        currentGravity: 'down',
        nextGravity: 'up',
        piecesUntilGravityFlip: (() => {
          const n = getNextGravityInterval();
          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.log(`[Gravity] interval selected: ${n}`);
          }
          return n;
        })(),
        lastGravity: 'down',
        gravityFlash: null,
        gravityPress: null,
        muted,
        sfxVolume,
        musicVolume,
        taughtCrush: true,
        taughtPlace: true,
        gravityDoneOnce: false,
        resumeCountdown: null,
        hoverCell: null,
        gravityAnim: null,
        boardFlip: null,
        clearAnim: null,
        explodeAnim: null,
        comboFlash: null,
        feedback: null,
        boardShake: false,
        debugStats: freshStats(),
      });

      const spawn = () => {
        if (epoch !== turnEpoch) return;
        spawnActivePiece();
        if (keepSettings) {
          set({
            phase: 'paused',
            phaseBeforePause: 'placing',
            settingsOpen: true,
            resumeCountdown: null,
          });
        }
      };

      if (deferSpawnMs > 0 && !keepSettings) {
        const delay = (fn: () => void, ms: number) => {
          if (typeof globalThis.setTimeout === 'function') {
            globalThis.setTimeout(fn, ms);
          } else {
            fn();
          }
        };
        delay(() => {
          if (epoch !== turnEpoch) return;
          if (get().appScreen !== 'game') return;
          spawnActivePiece();
        }, deferSpawnMs);
      } else {
        spawn();
      }
      pushMusic();
    },

    startGame: () => {
      set({
        appScreen: 'game',
        settingsOpen: false,
        phaseBeforePause: null,
        resumeCountdown: null,
      });
      get().init({ deferSpawnMs: 400 });
    },

    goToLanding: () => {
      turnEpoch += 1;
      set({
        appScreen: 'landing',
        settingsOpen: false,
        phase: 'placing',
        phaseBeforePause: null,
        resumeCountdown: null,
        activePiece: null,
        bombOrb: null,
        bombBoundaryEndsAt: null,
        pausedBombBoundaryRemaining: null,
        flipCharge: 0,
        flipReady: false,
        manualFlipQueued: false,
        slowCharge: 0,
        slowReady: false,
        slowPiecesRemaining: 0,
        gravityAnim: null,
        clearAnim: null,
        explodeAnim: null,
        comboFlash: null,
        feedback: null,
        boardShake: false,
        gravityFlash: null,
        gravityPress: null,
      });
      pushMusic();
    },

    dropNextPiece: () => spawnActivePiece(),

    slideActive: (sign) => {
      const state = get();
      if (state.phase !== 'placing') return false;
      if (state.bombOrb) {
        const next = tryBombSlide(state.board, state.bombOrb, sign);
        if (!next) return false;
        set({
          bombOrb: { ...state.bombOrb, ...next },
          taughtPlace: false,
        });
        return true;
      }
      if (!state.activePiece) return false;
      const next = trySlide(state.board, state.activePiece, sign);
      if (!next) return false;
      const moved = { ...state.activePiece, ...next };
      set({
        activePiece: moved,
        taughtPlace: false,
      });
      return true;
    },

    rotateActive: (dir) => {
      const state = get();
      if (state.phase !== 'placing' || !state.activePiece || state.bombOrb) {
        return false;
      }
      const result = tryRotate(state.board, state.activePiece, dir);
      if (!result) return false;
      unlockAudio();
      playSound('select');
      const moved = {
        ...state.activePiece,
        cells: result.cells,
        originRow: result.originRow,
        originCol: result.originCol,
      };
      set({
        activePiece: moved,
        taughtPlace: false,
      });
      return true;
    },

    tickFall: () => {
      const state = get();
      if (state.phase !== 'placing') return false;

      if (state.bombOrb) {
        const orb = state.bombOrb;
        if (orb.atBoundary || bombAtGravityBoundary(state.board, orb.row, orb.fallDir)) {
          const endsAt =
            state.bombBoundaryEndsAt ?? Date.now() + BOMB_BOUNDARY_MS;
          if (state.bombBoundaryEndsAt == null) {
            set({
              bombOrb: { ...orb, atBoundary: true },
              bombBoundaryEndsAt: endsAt,
            });
            return true;
          }
          if (Date.now() >= endsAt) {
            return detonateBombOrb();
          }
          return true;
        }
        const next = tryBombFallStep(state.board, orb);
        if (!next) {
          set({
            bombOrb: { ...orb, atBoundary: true },
            bombBoundaryEndsAt: Date.now() + BOMB_BOUNDARY_MS,
          });
          return true;
        }
        set({
          bombOrb: { ...orb, ...next, atBoundary: false },
          bombBoundaryEndsAt: null,
          taughtPlace: false,
        });
        return true;
      }

      if (!state.activePiece) return false;
      const active = state.activePiece;
      const next = tryFallStep(state.board, active);
      if (next) {
        const moved = { ...active, ...next };
        set({
          activePiece: moved,
          taughtPlace: false,
        });
        return true;
      }

      return lockActivePiece();
    },

    hardDrop: () => {
      const state = get();
      if (state.phase !== 'placing') return false;

      if (state.bombOrb) {
        const landed = bombHardDropOrigin(state.board, state.bombOrb);
        set({
          bombOrb: {
            ...state.bombOrb,
            ...landed,
            atBoundary: true,
          },
          bombBoundaryEndsAt: Date.now() + BOMB_BOUNDARY_MS,
          taughtPlace: false,
        });
        return true;
      }

      if (!state.activePiece) return false;
      const active = state.activePiece;
      const landed = hardDropOrigin(state.board, active);
      const moved = { ...active, ...landed };

      set({
        activePiece: moved,
        taughtPlace: false,
      });
      return lockActivePiece();
    },

    selectPiece: (id) => {
      const state = get();
      if (state.phase !== 'placing') return;
      if (!state.tray.some((p) => p.instanceId === id)) return;
      // Queue only — active piece already in play; switching not supported mid-fall.
      unlockAudio();
      playSound('select');
      set({ selectedId: id });
    },

    setHoverCell: (cell) => {
      if (get().phase !== 'placing') {
        set({ hoverCell: null });
        return;
      }
      set({ hoverCell: cell });
    },

    placeAt: (_row, _col) => {
      // Click-to-place replaced by auto-drop; treat click as hard drop.
      return get().hardDrop();
    },

    rotateGravity: () => {
      const state = get();
      if (state.phase === 'gameOver' || state.appScreen !== 'game') return;

      const latest = get();
      // Always reverse current gravity — randomness controls WHEN, not WHICH way.
      const applied = flipGravity(latest.currentGravity);
      const upcoming = flipGravity(applied);
      const nextInterval = getNextGravityInterval();
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log(
          `[Gravity] flip ${latest.currentGravity.toUpperCase()} → ${applied.toUpperCase()}`,
        );
        // eslint-disable-next-line no-console
        console.log(`[Gravity] interval selected: ${nextInterval}`);
      }

      unlockAudio();
      const accent = gravityFlipAccent;
      gravityFlipAccent = false;
      playGravityFlip(applied, accent);

      const flipMs = get().animationsEnabled ? GRAVITY_FLIP_MS : 0;

      set({
        currentGravity: applied,
        nextGravity: upcoming,
        lastGravity: applied,
        piecesUntilGravityFlip: nextInterval,
        gravityFlash: applied,
        gravityPress: applied,
        activePiece: null,
        phase: 'flipping',
        boardFlip: { direction: applied, durationMs: flipMs },
        gravityAnim: null,
        clearAnim: null,
      });
      setTimeout(() => {
        if (get().gravityFlash === applied) {
          set({ gravityFlash: null, gravityPress: null });
        }
      }, 450);

      const shiftId = ++turnEpoch;

      const recoverIfAborted = () => {
        const s = get();
        if (s.appScreen !== 'game' || s.phase === 'gameOver' || s.phase === 'paused') {
          return;
        }
        if (
          s.phase === 'flipping' ||
          s.phase === 'animatingGravity' ||
          s.phase === 'clearing'
        ) {
          set({
            phase: 'placing',
            boardFlip: null,
            gravityAnim: null,
            clearAnim: null,
          });
          if (!get().activePiece && !spawnActivePiece()) {
            endRun(get().board, get().score, { gravityDoneOnce: true });
          }
        }
      };

      void (async () => {
        if (flipMs > 0) await wait(flipMs);
        if (shiftId !== turnEpoch) {
          recoverIfAborted();
          return;
        }
        set({ boardFlip: null });

        let board = get().board;

        // Both Fluid and Solid: a gravity flip settles locked cells toward the new
        // direction. (Solid still skips packing on ordinary piece locks.)
        const from = board;
        const to = applyGravity(from, applied);
        const moved = maxTravelDistance(from, applied) > 0;
        const { animationsEnabled } = get();

        if (moved) {
          const durationMs = gravityDuration(from, applied, animationsEnabled);
          set({
            phase: 'animatingGravity',
            gravityAnim: { from, to, direction: applied, durationMs },
          });
          if (durationMs > 0) {
            playSound('slide');
            await wait(durationMs);
          }
          if (shiftId !== turnEpoch) {
            recoverIfAborted();
            return;
          }
          set({ board: to, gravityAnim: null });
          board = to;
        }

        if (hasCrushDeath(board, applied)) {
          endRun(board, get().score, { gravityDoneOnce: true });
          return;
        }

        await runCascadeLoop(board, applied, get().score, shiftId);
        if (shiftId !== turnEpoch) recoverIfAborted();
      })();
    },

    toggleMute: () => {
      const muted = !get().muted;
      setAudioMuted(muted);
      try {
        localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      } catch {
        /* ignore */
      }
      set({ muted });
      pushMusic();
    },

    setSfxVolume: (volume) => {
      const sfxVolume = Math.max(0, Math.min(1, volume));
      setAudioVolume(sfxVolume);
      saveSfxVolume(sfxVolume);
      set({ sfxVolume });
    },

    setMusicVolume: (volume) => {
      const musicVolume = Math.max(0, Math.min(1, volume));
      saveMusicVolume(musicVolume);
      set({ musicVolume });
      pushMusic();
    },

    togglePause: () => {
      const state = get();
      const { phase } = state;
      if (phase === 'gameOver') return;

      if (state.settingsOpen) {
        get().closeSettings(false);
        return;
      }

      if (phase === 'paused') {
        get().resume();
        return;
      }

      if (phase === 'resuming') {
        set({
          phase: 'paused',
          resumeCountdown: null,
        });
        pushMusic();
        return;
      }

      // Allow pause during resolution so bomb timers freeze fairly.
      const bombLeft =
        state.bombBoundaryEndsAt != null
          ? Math.max(0, state.bombBoundaryEndsAt - Date.now())
          : null;
      set({
        phase: 'paused',
        phaseBeforePause: phase,
        pausedBombBoundaryRemaining: bombLeft,
        bombBoundaryEndsAt: bombLeft != null ? Date.now() + bombLeft : null,
        resumeCountdown: null,
      });
      pushMusic();
    },

    openSettings: () => {
      const state = get();
      if (state.settingsOpen) return;

      if (state.appScreen === 'landing' || state.phase === 'gameOver') {
        set({ settingsOpen: true });
        return;
      }

      if (state.phase === 'resuming') {
        set({
          phase: 'paused',
          resumeCountdown: null,
          settingsOpen: true,
        });
        pushMusic();
        return;
      }

      if (state.phase === 'paused') {
        set({ settingsOpen: true });
        return;
      }

      const bombLeft =
        state.bombBoundaryEndsAt != null
          ? Math.max(0, state.bombBoundaryEndsAt - Date.now())
          : null;
      set({
        phase: 'paused',
        phaseBeforePause: state.phase,
        pausedBombBoundaryRemaining: bombLeft,
        bombBoundaryEndsAt: bombLeft != null ? Date.now() + bombLeft : null,
        resumeCountdown: null,
        settingsOpen: true,
      });
      pushMusic();
    },

    closeSettings: (andResume = false) => {
      if (!get().settingsOpen) return;
      set({ settingsOpen: false });
      if (andResume && get().phase === 'paused') {
        get().resume();
      }
    },

    resume: () => {
      const state = get();
      if (state.phase !== 'paused') return;
      if (state.settingsOpen) set({ settingsOpen: false });

      const bombLeft = state.pausedBombBoundaryRemaining;
      let resumePhase = state.phaseBeforePause ?? 'placing';
      // If we paused mid-resolve but the async work already finished/cleared
      // its anim state, don't restore a dead resolving phase (soft-lock).
      if (
        (resumePhase === 'flipping' ||
          resumePhase === 'animatingGravity' ||
          resumePhase === 'clearing') &&
        !state.boardFlip &&
        !state.gravityAnim &&
        !state.clearAnim &&
        !state.explodeAnim
      ) {
        resumePhase = 'placing';
      }

      set({
        phase: resumePhase,
        phaseBeforePause: null,
        resumeCountdown: null,
        pausedBombBoundaryRemaining: null,
        bombBoundaryEndsAt: bombLeft != null ? Date.now() + bombLeft : null,
      });

      if (
        resumePhase === 'placing' &&
        !get().activePiece &&
        !get().bombOrb
      ) {
        if (!spawnActivePiece()) {
          endRun(get().board, get().score, { gravityDoneOnce: true });
          return;
        }
      }
      pushMusic();
    },

    tickResumeCountdown: () => {
      // Instant resume — no countdown. Kept so older callers remain safe.
      if (get().phase === 'resuming') {
        set({ phase: 'paused', resumeCountdown: null });
        get().resume();
      }
    },

    restart: () => {
      set({ settingsOpen: false, appScreen: 'game' });
      get().init();
    },

    setBoardPreset: (id) => {
      if (!isBoardPresetId(id)) return;
      saveBoardPreset(id);
      set({ boardPreset: id, best: loadBest(id) });
      get().init();
    },

    toggleFluidMode: () => {
      const next = !get().fluidMode;
      saveFlag(FLUID_KEY, next);
      set({ fluidMode: next });
      pushMusic();
    },

    setFluidMode: (fluid) => {
      saveFlag(FLUID_KEY, fluid);
      set({ fluidMode: fluid });
      pushMusic();
    },

    toggleBlitzMode: () => {
      const next = !get().blitzMode;
      saveFlag(BLITZ_KEY, next);
      set({ blitzMode: next });
    },

    activateBomb: () => {
      const state = get();
      if (
        state.phase === 'gameOver' ||
        state.phase === 'paused' ||
        state.phase === 'resuming' ||
        state.phase !== 'placing'
      ) {
        return false;
      }
      if (state.bombOrb) {
        return detonateBombOrb();
      }
      if (!state.bombReady) return false;

      const fallDir = fallDirectionOrDefault(state.currentGravity);
      const orb = createBombOrb(state.board, fallDir);
      let tray = state.tray;
      const active = state.activePiece;
      if (active) {
        tray = [
          {
            instanceId: active.instanceId,
            defId: active.defId,
            cells: active.cells,
            tint: active.tint,
          },
          ...tray,
        ];
      }

      unlockAudio();
      playSound('select');
      set({
        tray,
        activePiece: null,
        selectedId: null,
        bombOrb: orb,
        bombBoundaryEndsAt: null,
        pausedBombBoundaryRemaining: null,
        bombCharge: 0,
        bombReady: false,
        nextPieceId: tray[0]?.instanceId ?? null,
        taughtPlace: false,
      });
      return true;
    },

    activateFlip: () => {
      const state = get();
      if (
        state.phase === 'gameOver' ||
        state.phase === 'paused' ||
        state.phase === 'resuming' ||
        state.phase !== 'placing'
      ) {
        return false;
      }
      if (state.bombOrb) return false;
      if (state.manualFlipQueued) return true;
      if (!state.flipReady) return false;

      // Active piece falling → queue; consume only when the flip executes.
      if (state.activePiece) {
        set({ manualFlipQueued: true, comboFlash: 'FLIP QUEUED' });
        unlockAudio();
        playSound('select');
        setTimeout(() => {
          if (get().comboFlash === 'FLIP QUEUED') set({ comboFlash: null });
        }, 500);
        return true;
      }

      // Immediate: consume Flip first, then resolve via rotateGravity.
      set({
        flipCharge: 0,
        flipReady: false,
        manualFlipQueued: false,
      });
      unlockAudio();
      playSound('select');
      gravityFlipAccent = true;
      get().rotateGravity();
      return true;
    },

    activateSlow: () => {
      const state = get();
      if (
        state.phase === 'gameOver' ||
        state.phase === 'paused' ||
        state.phase === 'resuming' ||
        state.phase !== 'placing'
      ) {
        return false;
      }
      // Ignore while Bomb is out or board is mid-power interaction.
      if (state.bombOrb) return false;
      // Do not stack — preserve READY charge until current Slow ends.
      if (state.slowPiecesRemaining > 0) return false;
      if (!state.slowReady) return false;

      unlockAudio();
      playSound('select');
      set({
        slowCharge: 0,
        slowReady: false,
        slowPiecesRemaining: SLOW_PIECE_COUNT,
        comboFlash: 'SLOW ×3',
      });
      setTimeout(() => {
        if (get().comboFlash === 'SLOW ×3') set({ comboFlash: null });
      }, 500);
      return true;
    },

    debugChargeAllPowers: () => {
      set({
        bombCharge: BOMB_MAX,
        bombReady: true,
        flipCharge: FLIP_MAX,
        flipReady: true,
        slowCharge: SLOW_MAX,
        slowReady: true,
      });
    },

    setGravityPress: (dir) => set({ gravityPress: dir }),

    toggleDebug: () => set({ debugOpen: !get().debugOpen }),

    debugResetBoard: () => {
      const empty = createBoardForPreset(get().boardPreset);
      const tray = get().tray;
      const active = get().activePiece;
      const restored = active
        ? [
            {
              instanceId: active.instanceId,
              defId: active.defId,
              cells: active.cells,
              tint: active.tint,
            },
            ...tray,
          ]
        : tray;
      set({
        board: empty,
        tray: restored,
        activePiece: null,
        lastDroppedId: null,
        hoverCell: null,
        gravityAnim: null,
        clearAnim: null,
        phase: 'placing',
        selectedId: null,
      });
      spawnActivePiece();
    },

    debugEmptyBoard: () => {
      const empty = createBoardForPreset(get().boardPreset);
      set({
        board: empty,
        gravityAnim: null,
        clearAnim: null,
        lastDroppedId: null,
        activePiece: null,
        phase: 'placing',
        selectedId: null,
      });
      spawnActivePiece();
    },

    debugRandomFill: () => {
      const board = randomFillBoard(
        createBoardForPreset(get().boardPreset),
        0.4,
      );
      set({
        board,
        lastDroppedId: null,
        activePiece: null,
        phase: 'placing',
        selectedId: null,
      });
      if (!spawnActivePiece()) {
        endRun(board, get().score);
      }
    },

    debugSetPieces: (defIds) => {
      const tray = defIds.map((id, i) => pieceFromDefId(id, i % 5));
      set({
        tray,
        nextPieceId: tray[0]?.instanceId ?? null,
        selectedId: null,
        lastDroppedId: null,
        activePiece: null,
        phase: 'placing',
      });
      spawnActivePiece();
    },

    debugToggleCell: (row, col) => {
      const board = cloneBoard(get().board);
      board[row][col] = board[row][col] ? null : createBlock(0);
      set({ board });
    },

    debugForceGravity: (dir) => {
      if (get().currentGravity === dir) return;
      // rotateGravity always flips current → opposite.
      get().rotateGravity();
    },

    debugTriggerClear: () => {
      const board = get().board;
      const lines = findCompletedLines(board);
      if (countLines(lines) === 0) return;
      const cleared = clearCompletedLines(board, lines);
      set({ board: cleared });
    },

    debugAdjustScore: (delta) => set({ score: Math.max(0, get().score + delta) }),

    debugToggleAnimations: () => set({ animationsEnabled: !get().animationsEnabled }),

    debugSimulateGameOver: () => {
      playSound('gameOver');
      set({ phase: 'gameOver' });
    },

    debugToggleMatrix: () => set({ showMatrix: !get().showMatrix }),

    getBoardMatrix: () => boardToMatrix(get().board),
  };
});

export function previewPlacement(
  board: Board,
  piece: { cells: TrayPiece['cells']; tint: number } | undefined,
  hover: { row: number; col: number } | null,
): { cells: Array<{ row: number; col: number }>; valid: boolean } | null {
  if (!piece || !hover) return null;
  const cells = piece.cells.map(([dr, dc]) => ({
    row: hover.row + dr,
    col: hover.col + dc,
  }));
  const valid = canPlacePiece(board, piece.cells, hover.row, hover.col);
  return { cells, valid };
}

export function activePiecePreview(
  active: ActivePiece | null,
): {
  cells: Array<{ row: number; col: number }>;
  tint: number;
} | null {
  if (!active) return null;
  const cells = active.cells.map(([dr, dc]) => ({
    row: active.originRow + dr,
    col: active.originCol + dc,
  }));
  return {
    tint: active.tint,
    cells,
  };
}

export function ghostLandingPreview(
  board: Board,
  active: ActivePiece | null,
): {
  cells: Array<{ row: number; col: number }>;
  tint: number;
} | null {
  if (!active) return null;
  const cells = ghostLandingCells(board, active);
  if (!cells) return null;
  return {
    tint: active.tint,
    cells,
  };
}

export { gravityDestinations, countOccupied };
