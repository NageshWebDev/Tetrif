import { useEffect, useRef, useState } from 'react';
import { unlockAudio } from '../audio/audio';
import { unlockMusic } from '../audio/music';
import { effectiveFallMs, fallMsForLevel } from '../game';
import { useGameStore } from '../store/gameStore';
import { Board } from './Board';
import { DebugPanel } from './DebugPanel';
import { GameOver } from './GameOver';
import { Landing } from './Landing';
import { Pause } from './Pause';
import { Score } from './Score';
import { SettingsDialog } from './SettingsDialog';
import { PlayRail, StatsPanel } from './StatsPanel';
import { DesktopOnlyNotice, useIsDesktopClient } from './DesktopOnly';
import './Game.css';

const ARROW_MAP: Record<string, 'up' | 'down' | 'left' | 'right'> = {
  ArrowUp: 'up',
  ArrowLeft: 'left',
  ArrowDown: 'down',
  ArrowRight: 'right',
};

const SOFT_FALL_MS = 50;

export function Game() {
  const appScreen = useGameStore((s) => s.appScreen);
  const phase = useGameStore((s) => s.phase);
  const fluidMode = useGameStore((s) => s.fluidMode);
  const level = useGameStore((s) => s.level);
  const blitzMode = useGameStore((s) => s.blitzMode);
  const slideActive = useGameStore((s) => s.slideActive);
  const rotateActive = useGameStore((s) => s.rotateActive);
  const tickFall = useGameStore((s) => s.tickFall);
  const hardDrop = useGameStore((s) => s.hardDrop);
  const togglePause = useGameStore((s) => s.togglePause);
  const restart = useGameStore((s) => s.restart);
  const activateBomb = useGameStore((s) => s.activateBomb);
  const activateFlip = useGameStore((s) => s.activateFlip);
  const activateSlow = useGameStore((s) => s.activateSlow);
  const goToLanding = useGameStore((s) => s.goToLanding);
  const desktop = useIsDesktopClient();

  const [softDrop, setSoftDrop] = useState(false);
  const softKeys = useRef(new Set<string>());
  const fallingId = useGameStore((s) => s.activePiece?.instanceId ?? null);
  const bombActive = useGameStore((s) => s.bombOrb != null);
  const slowPiecesRemaining = useGameStore((s) => s.slowPiecesRemaining);
  const fallMs = effectiveFallMs(fallMsForLevel(level, blitzMode), slowPiecesRemaining);

  useEffect(() => {
    if (appScreen !== 'game') return;
    if (phase !== 'placing' || (!fallingId && !bombActive)) return;
    const ms = softDrop ? SOFT_FALL_MS : fallMs;
    const id = window.setInterval(() => {
      tickFall();
    }, ms);
    return () => window.clearInterval(id);
  }, [appScreen, phase, fallingId, bombActive, softDrop, fallMs, tickFall]);

  // Auto-pause when the tab/window becomes hidden.
  // This prevents "background play" and avoids timing-based unfairness on return.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== 'hidden') return;
      const s = useGameStore.getState();
      if (s.appScreen !== 'game') return;
      if (s.phase !== 'placing') return;
      if (s.settingsOpen) return;
      togglePause();
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [togglePause]);

  useEffect(() => {
    if (appScreen !== 'game') return;

    const onKeyDown = (e: KeyboardEvent) => {
      unlockAudio();
      const state = useGameStore.getState();
      if (
        state.appScreen === 'game' &&
        state.phase !== 'paused' &&
        state.phase !== 'resuming' &&
        state.phase !== 'gameOver' &&
        !state.settingsOpen
      ) {
        unlockMusic(state.fluidMode ? 'fluid' : 'solid');
      }

      if (e.key === 'Escape') {
        if (e.repeat) return;
        e.preventDefault();
        togglePause();
        return;
      }

      if (state.settingsOpen || state.phase === 'paused' || state.phase === 'resuming') {
        return;
      }

      if (e.key === 'Enter') {
        if (e.repeat) return;
        if (state.phase === 'gameOver') {
          const t = e.target;
          if (
            t instanceof HTMLInputElement ||
            t instanceof HTMLTextAreaElement ||
            t instanceof HTMLSelectElement ||
            (t instanceof HTMLElement && t.isContentEditable)
          ) {
            return;
          }
          e.preventDefault();
          restart();
        }
        return;
      }

      if (e.key === ' ' || e.code === 'Space') {
        if (state.phase === 'placing' && (state.activePiece || state.bombOrb)) {
          e.preventDefault();
          if (!e.repeat) hardDrop();
        }
        return;
      }

      if (e.key === 'z' || e.key === 'Z') {
        if (state.phase === 'placing' && state.activePiece && !state.bombOrb) {
          e.preventDefault();
          if (!e.repeat) rotateActive('cw');
        }
        return;
      }

      if (e.key === 'x' || e.key === 'X') {
        if (state.phase === 'placing' && state.activePiece && !state.bombOrb) {
          e.preventDefault();
          if (!e.repeat) rotateActive('ccw');
        }
        return;
      }

      if (e.code === 'KeyJ' || e.key === 'j' || e.key === 'J') {
        if (e.repeat) return;
        e.preventDefault();
        activateBomb();
        return;
      }

      if (e.code === 'KeyK' || e.key === 'k' || e.key === 'K') {
        if (e.repeat) return;
        e.preventDefault();
        activateFlip();
        return;
      }

      if (e.code === 'KeyL' || e.key === 'l' || e.key === 'L') {
        if (e.repeat) return;
        e.preventDefault();
        activateSlow();
        return;
      }

      const arrow = ARROW_MAP[e.key];
      if (!arrow) return;
      if (state.phase !== 'placing') return;

      if (!state.activePiece && !state.bombOrb) return;
      e.preventDefault();

      const fall = state.bombOrb?.fallDir ?? state.activePiece!.fallDir;
      if (arrow === fall) {
        softKeys.current.add(e.key);
        setSoftDrop(true);
        if (!e.repeat) tickFall();
        return;
      }

      const verticalFall = fall === 'up' || fall === 'down';
      if (verticalFall) {
        if (arrow === 'left') slideActive(-1);
        else if (arrow === 'right') slideActive(1);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (!softKeys.current.has(e.key)) return;
      softKeys.current.delete(e.key);
      if (softKeys.current.size === 0) setSoftDrop(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    appScreen,
    hardDrop,
    activateBomb,
    activateFlip,
    activateSlow,
    restart,
    rotateActive,
    slideActive,
    tickFall,
    togglePause,
  ]);

  if (appScreen === 'landing') {
    return <Landing />;
  }

  if (!desktop) {
    return (
      <div className="gg-app" data-mode={fluidMode ? 'fluid' : 'solid'}>
        <DesktopOnlyNotice fullscreen />
        <button type="button" className="gg-desktop-only-back" onClick={goToLanding}>
          Back to title
        </button>
      </div>
    );
  }

  return (
    <div
      className="gg-app"
      data-phase={phase}
      data-mode={fluidMode ? 'fluid' : 'solid'}
    >
      <div className="gg-app-fx" aria-hidden>
        <span className="gg-app-fx-block a" />
        <span className="gg-app-fx-block b" />
        <span className="gg-app-fx-block c" />
        <span className="gg-app-fx-block d" />
      </div>
      <Score />

      <div className="gg-shell gg-shell-enter">
        <div className="gg-main">
          <StatsPanel />
          <Board />
          <PlayRail />
        </div>
      </div>

      <GameOver />
      <SettingsDialog />
      <Pause />
      <DebugPanel />
    </div>
  );
}
