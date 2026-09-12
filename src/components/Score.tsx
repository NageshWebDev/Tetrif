import { CircleHelp, Pause as PauseIcon, Settings, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { HowTo } from './HowTo';
import './Score.css';

export function Score() {
  const muted = useGameStore((s) => s.muted);
  const phase = useGameStore((s) => s.phase);
  const settingsOpen = useGameStore((s) => s.settingsOpen);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const togglePause = useGameStore((s) => s.togglePause);
  const openSettings = useGameStore((s) => s.openSettings);
  const [howOpen, setHowOpen] = useState(false);
  const canPause =
    phase === 'placing' || phase === 'paused' || phase === 'resuming';
  const canOptions = phase !== 'gameOver';

  return (
    <header className="gg-score">
      <h1 className="gg-title">TETRIF</h1>

      <div className="gg-score-actions">
        <button
          type="button"
          className="gg-hud-btn"
          onClick={() => setHowOpen(true)}
          aria-label="How to play"
          title="How to play"
        >
          <CircleHelp size={14} strokeWidth={2.4} aria-hidden />
          HOW TO PLAY
        </button>
        {canOptions && (
          <button
            type="button"
            className="gg-hud-btn"
            onClick={openSettings}
            aria-label="Options"
            title="Options"
            aria-pressed={settingsOpen}
          >
            <Settings size={14} strokeWidth={2.4} aria-hidden />
            OPTIONS
          </button>
        )}
        {canPause && (
          <button
            type="button"
            className="gg-hud-btn"
            onClick={togglePause}
            aria-label={phase === 'paused' || phase === 'resuming' ? 'Resume' : 'Pause'}
            title="Pause (Esc)"
          >
            <PauseIcon size={14} strokeWidth={2.4} aria-hidden />
            {phase === 'paused' || phase === 'resuming' || settingsOpen ? 'PAUSED' : 'PAUSE'}
          </button>
        )}
        <button
          type="button"
          className="gg-hud-btn"
          onClick={toggleMute}
          aria-label="Toggle mute"
        >
          {muted ? (
            <VolumeX size={14} strokeWidth={2.4} aria-hidden />
          ) : (
            <Volume2 size={14} strokeWidth={2.4} aria-hidden />
          )}
          {muted ? 'SOUND OFF' : 'SOUND ON'}
        </button>
      </div>

      <HowTo open={howOpen} onClose={() => setHowOpen(false)} />
    </header>
  );
}
