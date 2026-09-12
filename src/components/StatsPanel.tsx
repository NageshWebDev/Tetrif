import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpDown, Bomb, Gauge, Layers, Timer, Trophy, Zap } from 'lucide-react';
import { BOMB_MAX, FLIP_MAX, SLOW_MAX, boardPxForPreset, speedFromLevel } from '../game';
import { useGameStore } from '../store/gameStore';
import { arrowForGravity } from './useGravityShiftClock';
import { PieceView } from './Piece';
import './StatsPanel.css';

function pad(n: number, width = 6) {
  return String(Math.max(0, Math.floor(n))).padStart(width, '0');
}

/** Display-only score count-up toward the authoritative store score. */
function AnimatedScore({ score }: { score: number }) {
  const [display, setDisplay] = useState(score);
  const [pulse, setPulse] = useState(false);
  const displayRef = useRef(score);
  const targetRef = useRef(score);
  const rafRef = useRef(0);
  const pulseTimer = useRef(0);

  useEffect(() => {
    targetRef.current = score;

    if (score <= displayRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      displayRef.current = score;
      setDisplay(score);
      return;
    }

    setPulse(true);
    window.clearTimeout(pulseTimer.current);
    pulseTimer.current = window.setTimeout(() => setPulse(false), 380);

    if (rafRef.current) return;

    const step = () => {
      const cur = displayRef.current;
      const goal = targetRef.current;
      if (goal <= cur) {
        displayRef.current = goal;
        setDisplay(goal);
        rafRef.current = 0;
        return;
      }
      const gap = goal - cur;
      const delta = Math.max(1, Math.ceil(gap * 0.22));
      const next = Math.min(goal, cur + delta);
      displayRef.current = next;
      setDisplay(next);
      if (next < goal) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = 0;
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      window.clearTimeout(pulseTimer.current);
    };
  }, [score]);

  return (
    <div className={`gg-stat-value${pulse ? ' score-pulse' : ''}`}>{pad(display)}</div>
  );
}

function useMeterFx(
  charge: number,
  ready: boolean,
): { pulse: boolean; readyPulse: boolean } {
  const prevCharge = useRef(charge);
  const prevReady = useRef(ready);
  const [pulse, setPulse] = useState(false);
  const [readyPulse, setReadyPulse] = useState(false);

  useEffect(() => {
    if (charge > prevCharge.current) {
      setPulse(true);
      const t = window.setTimeout(() => setPulse(false), 320);
      prevCharge.current = charge;
      return () => window.clearTimeout(t);
    }
    prevCharge.current = charge;
  }, [charge]);

  useEffect(() => {
    if (ready && !prevReady.current) {
      setReadyPulse(true);
      const t = window.setTimeout(() => setReadyPulse(false), 420);
      prevReady.current = ready;
      return () => window.clearTimeout(t);
    }
    prevReady.current = ready;
  }, [ready]);

  return { pulse, readyPulse };
}

/** Left rail — score / progression */
export function StatsPanel() {
  const score = useGameStore((s) => s.score);
  const best = useGameStore((s) => s.best);
  const level = useGameStore((s) => s.level);
  const lines = useGameStore((s) => s.debugStats.totalLinesCleared);
  const boardPreset = useGameStore((s) => s.boardPreset);
  const currentGravity = useGameStore((s) => s.currentGravity);
  const fluidMode = useGameStore((s) => s.fluidMode);
  const speed = speedFromLevel(level);
  const panelH = boardPxForPreset(boardPreset);

  return (
    <aside className="gg-stats gg-rail" style={{ height: panelH }}>
      <div className="gg-stat-card gg-stat-mode">
        <div className="gg-stat-label">Mode</div>
        <div
          className={`gg-mode-chip${fluidMode ? ' fluid' : ' solid'}`}
          title={fluidMode ? 'Fluid mode' : 'Solid mode'}
        >
          <span className="gg-mode-chip-icon" aria-hidden>
            {fluidMode ? (
              <>
                <i />
                <i />
                <i />
              </>
            ) : (
              <>
                <i />
                <i />
                <i />
                <i />
              </>
            )}
          </span>
          <span className="gg-mode-chip-copy">
            <span className="gg-mode-chip-name">{fluidMode ? 'FLUID' : 'SOLID'}</span>
            <span className="gg-mode-chip-desc">
              {fluidMode ? 'Reactive · Free-flowing' : 'Strategic · Grid-based'}
            </span>
          </span>
        </div>
      </div>

      <div className="gg-stat-card">
        <div className="gg-stat-block">
          <div className="gg-stat-label">
            <Zap size={12} strokeWidth={2.4} aria-hidden />
            Score
          </div>
          <AnimatedScore score={score} />
        </div>
      </div>

      <div className="gg-stat-card">
        <div className="gg-stat-block">
          <div className="gg-stat-label">
            <Trophy size={12} strokeWidth={2.4} aria-hidden />
            Best
          </div>
          <div className="gg-stat-value">{pad(Math.max(best, score))}</div>
        </div>
      </div>

      <div className="gg-stat-card gg-stat-card-row">
        <div className="gg-stat-block">
          <div className="gg-stat-label">
            <Layers size={12} strokeWidth={2.4} aria-hidden />
            Level
          </div>
          <div className="gg-stat-value gg-stat-sm">{pad(level, 2)}</div>
        </div>
        <div className="gg-stat-block">
          <div className="gg-stat-label">
            <Gauge size={12} strokeWidth={2.4} aria-hidden />
            Speed
          </div>
          <div className="gg-stat-value gg-stat-sm">{pad(speed, 2)}</div>
        </div>
      </div>

      <div className="gg-stat-card gg-stat-card-row">
        <div className="gg-stat-block">
          <div className="gg-stat-label">
            <Layers size={12} strokeWidth={2.4} aria-hidden />
            Lines
          </div>
          <div className="gg-stat-value gg-stat-sm">{pad(lines, 3)}</div>
        </div>
        <div className="gg-stat-block">
          <div className="gg-stat-label">
            <ArrowDown size={12} strokeWidth={2.4} aria-hidden />
            Gravity
          </div>
          <div className="gg-stat-value gg-stat-sm" aria-label={`Gravity ${currentGravity}`}>
            {arrowForGravity(currentGravity)}
          </div>
        </div>
      </div>
    </aside>
  );
}

/** Right rail — next piece + powers */
export function PlayRail() {
  const next = useGameStore((s) => s.tray[0] ?? null);
  const boardPreset = useGameStore((s) => s.boardPreset);
  const bombCharge = useGameStore((s) => s.bombCharge);
  const bombReady = useGameStore((s) => s.bombReady);
  const bombOrb = useGameStore((s) => s.bombOrb);
  const flipCharge = useGameStore((s) => s.flipCharge);
  const flipReady = useGameStore((s) => s.flipReady);
  const flipQueued = useGameStore((s) => s.manualFlipQueued);
  const slowCharge = useGameStore((s) => s.slowCharge);
  const slowReady = useGameStore((s) => s.slowReady);
  const slowPiecesRemaining = useGameStore((s) => s.slowPiecesRemaining);
  const bombFx = useMeterFx(bombCharge, bombReady);
  const flipFx = useMeterFx(flipCharge, flipReady);
  const slowFx = useMeterFx(slowCharge, slowReady);
  const panelH = boardPxForPreset(boardPreset);

  let bombStatus = `${bombCharge} / ${BOMB_MAX}`;
  if (bombOrb) bombStatus = 'ACTIVE [J DETONATE]';
  else if (bombReady) bombStatus = 'READY [J]';

  let flipStatus = `${flipCharge} / ${FLIP_MAX}`;
  if (flipQueued) flipStatus = 'QUEUED [K]';
  else if (flipReady) flipStatus = 'READY [K]';

  let slowStatus = `${slowCharge} / ${SLOW_MAX}`;
  if (slowPiecesRemaining > 0) {
    slowStatus =
      slowReady || slowCharge > 0
        ? `×${slowPiecesRemaining} · ${slowCharge}/${SLOW_MAX}`
        : `×${slowPiecesRemaining}`;
  } else if (slowReady) {
    slowStatus = 'READY [L]';
  }

  return (
    <aside className="gg-play-rail gg-rail" style={{ height: panelH }}>
      <div className="gg-stat-card gg-stat-card-piece">
        <div className="gg-stat-label">Next</div>
        <div className="gg-stat-next-slot">
          {next ? (
            <PieceView piece={next} selected={false} dimmed={false} />
          ) : (
            <div className="gg-piece-slot" aria-hidden />
          )}
        </div>
      </div>

      <div
        className={`gg-stat-card gg-stat-power gg-stat-bomb${bombReady || bombOrb ? ' charged' : ''}${bombFx.pulse ? ' meter-pulse' : ''}${bombFx.readyPulse ? ' ready-pulse' : ''}`}
      >
        <div className="gg-stat-label">
          <Bomb size={12} strokeWidth={2.4} aria-hidden />
          Bomb
        </div>
        <div className="gg-stat-value gg-stat-sm gg-stat-bomb-status">{bombStatus}</div>
        <div
          className="gg-stat-bomb-meter"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={BOMB_MAX}
          aria-valuenow={bombCharge}
          aria-label="Bomb charge"
        >
          <div
            className="gg-stat-bomb-fill"
            style={{ width: `${(bombCharge / BOMB_MAX) * 100}%` }}
          />
        </div>
      </div>

      <div
        className={`gg-stat-card gg-stat-power gg-stat-flip${flipReady || flipQueued ? ' charged' : ''}${flipFx.pulse ? ' meter-pulse' : ''}${flipFx.readyPulse ? ' ready-pulse' : ''}`}
      >
        <div className="gg-stat-label">
          <ArrowUpDown size={12} strokeWidth={2.4} aria-hidden />
          Flip
        </div>
        <div className="gg-stat-value gg-stat-sm gg-stat-flip-status">{flipStatus}</div>
        <div
          className="gg-stat-flip-meter"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={FLIP_MAX}
          aria-valuenow={flipCharge}
          aria-label="Flip charge"
        >
          <div
            className="gg-stat-flip-fill"
            style={{ width: `${(flipCharge / FLIP_MAX) * 100}%` }}
          />
        </div>
      </div>

      <div
        className={`gg-stat-card gg-stat-power gg-stat-slow${slowReady || slowPiecesRemaining > 0 ? ' charged' : ''}${slowFx.pulse ? ' meter-pulse' : ''}${slowFx.readyPulse ? ' ready-pulse' : ''}`}
      >
        <div className="gg-stat-label">
          <Timer size={12} strokeWidth={2.4} aria-hidden />
          Slow
        </div>
        <div className="gg-stat-value gg-stat-sm gg-stat-slow-status">{slowStatus}</div>
        <div
          className="gg-stat-slow-meter"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={SLOW_MAX}
          aria-valuenow={slowCharge}
          aria-label="Slow charge"
        >
          <div
            className="gg-stat-slow-bar"
            style={{ width: `${(slowCharge / SLOW_MAX) * 100}%` }}
          />
        </div>
      </div>
    </aside>
  );
}
