import { useEffect, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Bomb,
  Pause,
  RotateCw,
  Timer,
} from 'lucide-react';
import { unlockAudio } from '../audio/audio';
import { useGameStore } from '../store/gameStore';
import './TouchPad.css';

type Props = {
  onSoftDropChange: (active: boolean) => void;
};

function useShowTouchPad(): boolean {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px), (pointer: coarse), (hover: none)');
    const update = () => {
      const touchy = (navigator.maxTouchPoints ?? 0) > 0 || 'ontouchstart' in window;
      setShow(mq.matches || touchy);
    };
    update();
    mq.addEventListener('change', update);
    window.addEventListener('resize', update);
    return () => {
      mq.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return show;
}

export function TouchPad({ onSoftDropChange }: Props) {
  const show = useShowTouchPad();
  const phase = useGameStore((s) => s.phase);
  const slideActive = useGameStore((s) => s.slideActive);
  const rotateActive = useGameStore((s) => s.rotateActive);
  const tickFall = useGameStore((s) => s.tickFall);
  const hardDrop = useGameStore((s) => s.hardDrop);
  const activateBomb = useGameStore((s) => s.activateBomb);
  const activateFlip = useGameStore((s) => s.activateFlip);
  const activateSlow = useGameStore((s) => s.activateSlow);
  const togglePause = useGameStore((s) => s.togglePause);
  const bombReady = useGameStore((s) => s.bombReady);
  const bombOrb = useGameStore((s) => s.bombOrb);
  const flipReady = useGameStore((s) => s.flipReady);
  const slowReady = useGameStore((s) => s.slowReady);

  useEffect(() => {
    return () => onSoftDropChange(false);
  }, [onSoftDropChange]);

  if (!show) return null;
  if (phase === 'gameOver' || phase === 'paused' || phase === 'resuming') return null;

  const playing = phase === 'placing';

  const tap = (fn: () => void) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    unlockAudio();
    if (!playing) return;
    fn();
  };

  const softStart = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    unlockAudio();
    if (!playing) return;
    onSoftDropChange(true);
    tickFall();
    const target = e.currentTarget;
    const release = () => {
      onSoftDropChange(false);
      try {
        target.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
      target.removeEventListener('pointerup', release);
      target.removeEventListener('pointercancel', release);
      target.removeEventListener('lostpointercapture', release);
    };
    target.setPointerCapture(e.pointerId);
    target.addEventListener('pointerup', release);
    target.addEventListener('pointercancel', release);
    target.addEventListener('lostpointercapture', release);
  };

  return (
    <div className="gg-touch" role="group" aria-label="Touch controls">
      <div className="gg-touch-row move">
        <button
          type="button"
          className="gg-touch-btn"
          aria-label="Move left"
          disabled={!playing}
          onPointerDown={tap(() => slideActive(-1))}
        >
          <ArrowLeft size={22} strokeWidth={2.4} aria-hidden />
        </button>
        <button
          type="button"
          className="gg-touch-btn soft"
          aria-label="Soft drop"
          disabled={!playing}
          onPointerDown={softStart}
        >
          <ArrowDownToLine size={22} strokeWidth={2.4} aria-hidden />
          <span>SOFT</span>
        </button>
        <button
          type="button"
          className="gg-touch-btn"
          aria-label="Move right"
          disabled={!playing}
          onPointerDown={tap(() => slideActive(1))}
        >
          <ArrowRight size={22} strokeWidth={2.4} aria-hidden />
        </button>
      </div>

      <div className="gg-touch-row actions">
        <button
          type="button"
          className="gg-touch-btn"
          aria-label="Rotate"
          disabled={!playing}
          onPointerDown={tap(() => rotateActive('cw'))}
        >
          <RotateCw size={20} strokeWidth={2.4} aria-hidden />
          <span>ROT</span>
        </button>
        <button
          type="button"
          className="gg-touch-btn hard"
          aria-label="Hard drop"
          disabled={!playing}
          onPointerDown={tap(() => hardDrop())}
        >
          <span>DROP</span>
        </button>
        <button
          type="button"
          className="gg-touch-btn"
          aria-label="Pause"
          onPointerDown={(e) => {
            e.preventDefault();
            unlockAudio();
            togglePause();
          }}
        >
          <Pause size={20} strokeWidth={2.4} aria-hidden />
        </button>
      </div>

      <div className="gg-touch-row powers">
        <button
          type="button"
          className={`gg-touch-btn power bomb${bombReady || bombOrb ? ' ready' : ''}`}
          aria-label="Bomb"
          disabled={!playing}
          onPointerDown={tap(() => activateBomb())}
        >
          <Bomb size={18} strokeWidth={2.4} aria-hidden />
          <span>BOMB</span>
        </button>
        <button
          type="button"
          className={`gg-touch-btn power flip${flipReady ? ' ready' : ''}`}
          aria-label="Flip"
          disabled={!playing}
          onPointerDown={tap(() => activateFlip())}
        >
          <ArrowUpDown size={18} strokeWidth={2.4} aria-hidden />
          <span>FLIP</span>
        </button>
        <button
          type="button"
          className={`gg-touch-btn power slow${slowReady ? ' ready' : ''}`}
          aria-label="Slow"
          disabled={!playing}
          onPointerDown={tap(() => activateSlow())}
        >
          <Timer size={18} strokeWidth={2.4} aria-hidden />
          <span>SLOW</span>
        </button>
      </div>
    </div>
  );
}
