import { useEffect, useState } from 'react';
import {
  ensureProfile,
  isValidName,
  NAME_MAX,
  recordLocalBest,
  setPlayerName,
} from '../player/profile';
import { submitScore, type SubmitResult } from '../player/leaderboard';
import { getBoardPreset } from '../game';
import { useGameStore } from '../store/gameStore';
import './Overlay.css';

export function GameOver() {
  const phase = useGameStore((s) => s.phase);
  const score = useGameStore((s) => s.score);
  const best = useGameStore((s) => s.best);
  const boardPreset = useGameStore((s) => s.boardPreset);
  const blitzMode = useGameStore((s) => s.blitzMode);
  const restart = useGameStore((s) => s.restart);
  const goToLanding = useGameStore((s) => s.goToLanding);

  const [name, setName] = useState('');
  const [submitState, setSubmitState] = useState<
    'idle' | 'submitting' | 'done' | 'error'
  >('idle');
  const [submitMsg, setSubmitMsg] = useState('');
  const [nameNeeded, setNameNeeded] = useState(false);

  useEffect(() => {
    if (phase !== 'gameOver') return;
    let cancelled = false;
    void (async () => {
      const profile = await ensureProfile();
      if (cancelled) return;
      setName(profile.name);
      setNameNeeded(!isValidName(profile.name));
      await recordLocalBest(score);
      setSubmitState('idle');
      setSubmitMsg('');
    })();
    return () => {
      cancelled = true;
    };
  }, [phase, score]);

  if (phase !== 'gameOver') return null;

  const onSubmit = async () => {
    if (submitState === 'submitting' || submitState === 'done') return;
    let profile = await ensureProfile();
    if (!isValidName(profile.name)) {
      const saved = await setPlayerName(name);
      if (!saved) {
        setSubmitState('error');
        setSubmitMsg(`Enter a name (1–${NAME_MAX} characters).`);
        setNameNeeded(true);
        return;
      }
      profile = saved;
      setNameNeeded(false);
    }
    setSubmitState('submitting');
    const result: SubmitResult = await submitScore({
      playerId: profile.playerId,
      name: profile.name,
      score,
      gridSize: getBoardPreset(boardPreset).shortSide,
      blitz: blitzMode,
    });
    if (!result.ok) {
      setSubmitState('error');
      setSubmitMsg(result.error);
      return;
    }
    setSubmitState('done');
    if (!result.accepted) {
      setSubmitMsg('Not quite top 100 — keep going.');
    } else if (result.rank != null) {
      const where = result.source === 'global' ? 'global' : 'device';
      setSubmitMsg(`Rank #${result.rank} on the ${where} board.`);
    } else {
      setSubmitMsg('Submitted.');
    }
  };

  return (
    <div className="gg-overlay">
      <div className="gg-overlay-card">
        <div className="gg-overlay-brand">TETRIF</div>
        <div className="gg-overlay-title">GAME OVER</div>
        <div className="gg-overlay-score">{score.toLocaleString()}</div>
        <div className="gg-overlay-best">
          BEST
          <strong>{Math.max(best, score).toLocaleString()}</strong>
        </div>

        {nameNeeded ? (
          <div className="gg-overlay-name">
            <label htmlFor="go-name">Display name</label>
            <input
              id="go-name"
              type="text"
              maxLength={NAME_MAX}
              value={name}
              placeholder="Up to 20 characters"
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        ) : name ? (
          <p className="gg-overlay-as">as {name}</p>
        ) : null}

        <button
          type="button"
          className="gg-overlay-btn"
          disabled={submitState === 'submitting' || submitState === 'done'}
          onClick={() => void onSubmit()}
        >
          {submitState === 'submitting'
            ? 'SUBMITTING…'
            : submitState === 'done'
              ? 'SUBMITTED'
              : 'SUBMIT SCORE'}
        </button>
        {submitMsg ? <p className="gg-overlay-submit-msg">{submitMsg}</p> : null}

        <button type="button" className="gg-overlay-btn ghost" onClick={restart}>
          RESTART
        </button>
        <button type="button" className="gg-overlay-btn ghost" onClick={goToLanding}>
          TITLE SCREEN
        </button>
        <div className="gg-overlay-hint">ENTER · RESTART</div>
      </div>
    </div>
  );
}
