import { createPortal } from 'react-dom';
import { LogOut, Play, RotateCcw, Settings } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import './Overlay.css';
import './Pause.css';

export function Pause() {
  const phase = useGameStore((s) => s.phase);
  const settingsOpen = useGameStore((s) => s.settingsOpen);
  const resume = useGameStore((s) => s.resume);
  const restart = useGameStore((s) => s.restart);
  const openSettings = useGameStore((s) => s.openSettings);
  const goToLanding = useGameStore((s) => s.goToLanding);

  if (settingsOpen) return null;
  if (phase !== 'paused') return null;

  return createPortal(
    <div
      className="gg-overlay gg-pause-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Paused"
    >
      <div className="gg-pause-card">
        <span className="gg-pause-deco t" aria-hidden />
        <span className="gg-pause-deco l" aria-hidden />
        <span className="gg-pause-deco z" aria-hidden />
        <span className="gg-pause-deco o" aria-hidden />

        <div className="gg-pause-brand">TETRIF</div>
        <h2 className="gg-pause-title">PAUSED</h2>
        <p className="gg-pause-tagline">Take a break. The blocks will wait.</p>

        <button type="button" className="gg-pause-btn primary" onClick={resume}>
          <Play size={16} strokeWidth={2.6} fill="currentColor" aria-hidden />
          RESUME
        </button>
        <button type="button" className="gg-pause-btn ghost" onClick={openSettings}>
          <Settings size={16} strokeWidth={2.4} aria-hidden />
          OPTIONS
        </button>
        <button type="button" className="gg-pause-btn ghost" onClick={restart}>
          <RotateCcw size={16} strokeWidth={2.4} aria-hidden />
          RESTART
        </button>
        <button type="button" className="gg-pause-btn ghost" onClick={goToLanding}>
          <LogOut size={16} strokeWidth={2.4} aria-hidden />
          EXIT
        </button>

        <div className="gg-pause-hint">
          <span className="gg-pause-hint-line" aria-hidden />
          <span className="gg-pause-esc">
            <kbd>ESC</kbd> Close
          </span>
          <span className="gg-pause-hint-line" aria-hidden />
        </div>
      </div>
    </div>,
    document.body,
  );
}
