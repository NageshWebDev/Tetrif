import { createPortal } from 'react-dom';
import { useGameStore } from '../store/gameStore';
import './Overlay.css';
import './Pause.css';

export function Pause() {
  const phase = useGameStore((s) => s.phase);
  const settingsOpen = useGameStore((s) => s.settingsOpen);
  const resume = useGameStore((s) => s.resume);
  const restart = useGameStore((s) => s.restart);
  const openSettings = useGameStore((s) => s.openSettings);

  if (settingsOpen) return null;
  if (phase !== 'paused') return null;

  return createPortal(
    <div className="gg-overlay" role="dialog" aria-modal="true">
      <div className="gg-overlay-card">
        <div className="gg-overlay-title">PAUSED</div>
        <button type="button" className="gg-overlay-btn" onClick={resume}>
          RESUME
        </button>
        <button type="button" className="gg-overlay-btn ghost" onClick={openSettings}>
          OPTIONS
        </button>
        <button type="button" className="gg-overlay-btn ghost" onClick={restart}>
          RESTART
        </button>
        <p className="gg-overlay-hint gg-pause-keys">
          <kbd>J</kbd> Bomb · <kbd>K</kbd> Flip · <kbd>L</kbd> Slow
        </p>
        <div className="gg-overlay-hint">ESC</div>
      </div>
    </div>,
    document.body,
  );
}
