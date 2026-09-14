import { useEffect, useRef, useState } from 'react';
import { Share2 } from 'lucide-react';
import {
  ensureProfile,
  isValidName,
  NAME_MAX,
  recordLocalBest,
  setPlayerName,
} from '../player/profile';
import { submitScore, type SubmitResult } from '../player/leaderboard';
import { shareChallenge } from '../player/share';
import { getBoardPreset } from '../game';
import { useGameStore } from '../store/gameStore';
import './Overlay.css';
import './GameOver.css';

function statusFromResult(result: SubmitResult): { state: 'done' | 'error'; msg: string } {
  if (!result.ok) return { state: 'error', msg: result.error };
  if (!result.accepted) return { state: 'done', msg: 'Not quite top 100 — keep going.' };
  if (result.rank != null) {
    const where = result.source === 'global' ? 'Global' : 'Device';
    const mode = result.mode === 'fluid' ? 'Fluid' : 'Solid';
    return {
      state: 'done',
      msg: `Rank #${result.rank} · ${mode} · ${where}`,
    };
  }
  return { state: 'done', msg: 'Saved.' };
}

export function GameOver() {
  const phase = useGameStore((s) => s.phase);
  const score = useGameStore((s) => s.score);
  const best = useGameStore((s) => s.best);
  const boardPreset = useGameStore((s) => s.boardPreset);
  const blitzMode = useGameStore((s) => s.blitzMode);
  const fluidMode = useGameStore((s) => s.fluidMode);
  const restart = useGameStore((s) => s.restart);
  const goToLanding = useGameStore((s) => s.goToLanding);

  const [name, setName] = useState('');
  const [submitState, setSubmitState] = useState<
    'idle' | 'submitting' | 'done' | 'error'
  >('idle');
  const [submitMsg, setSubmitMsg] = useState('');
  const [nameNeeded, setNameNeeded] = useState(false);
  const [shareMsg, setShareMsg] = useState('');
  const submittedForScore = useRef<number | null>(null);

  useEffect(() => {
    if (phase !== 'gameOver') {
      submittedForScore.current = null;
      setShareMsg('');
      return;
    }
    let cancelled = false;
    void (async () => {
      const profile = await ensureProfile();
      if (cancelled) return;
      setName(profile.name);
      await recordLocalBest(score);

      if (!isValidName(profile.name)) {
        setNameNeeded(true);
        setSubmitState('idle');
        setSubmitMsg(`Enter a name (1–${NAME_MAX} characters) to save your score.`);
        return;
      }

      if (submittedForScore.current === score) return;
      submittedForScore.current = score;
      setNameNeeded(false);
      setSubmitState('submitting');
      setSubmitMsg('Saving…');
      const result = await submitScore({
        playerId: profile.playerId,
        name: profile.name,
        score,
        gridSize: getBoardPreset(boardPreset).shortSide,
        blitz: blitzMode,
        mode: fluidMode ? 'fluid' : 'solid',
      });
      if (cancelled) return;
      const { state, msg } = statusFromResult(result);
      setSubmitState(state);
      setSubmitMsg(msg);
    })();
    return () => {
      cancelled = true;
    };
  }, [phase, score, boardPreset, blitzMode, fluidMode]);

  const saveWithName = async () => {
    if (submitState === 'submitting' || submitState === 'done') return;
    const saved = await setPlayerName(name);
    if (!saved) {
      setSubmitState('error');
      setSubmitMsg(`Enter a name (1–${NAME_MAX} characters).`);
      setNameNeeded(true);
      return;
    }
    setName(saved.name);
    setNameNeeded(false);
    submittedForScore.current = score;
    setSubmitState('submitting');
    setSubmitMsg('Saving…');
    const result = await submitScore({
      playerId: saved.playerId,
      name: saved.name,
      score,
      gridSize: getBoardPreset(boardPreset).shortSide,
      blitz: blitzMode,
      mode: fluidMode ? 'fluid' : 'solid',
    });
    const { state, msg } = statusFromResult(result);
    setSubmitState(state);
    setSubmitMsg(msg);
  };

  const challengeFriend = async () => {
    const mode = fluidMode ? 'fluid' : 'solid';
    const outcome = await shareChallenge(score, mode, name);
    if (outcome === 'shared') setShareMsg('Shared — good luck to them.');
    else if (outcome === 'copied') setShareMsg('Challenge copied. Paste it anywhere.');
    else setShareMsg('Couldn’t share — copy the link from your browser.');
    window.setTimeout(() => setShareMsg(''), 3200);
  };

  if (phase !== 'gameOver') return null;

  const displayBest = Math.max(best, score);

  return (
    <div className="gg-overlay gg-go-overlay">
      <div className="gg-go-card">
        <span className="gg-go-piece t" aria-hidden />
        <span className="gg-go-piece o" aria-hidden />
        <span className="gg-go-piece l" aria-hidden />
        <span className="gg-go-piece s" aria-hidden />

        <div className="gg-go-brand">TETRIF</div>
        <h2 className="gg-go-title">GAME OVER</h2>
        <p className="gg-go-tagline">SAME BLOCKS. A HIGHER YOU.</p>

        <div className="gg-go-scorebox">
          <div className="gg-go-stat">
            <span className="gg-go-stat-label">SCORE</span>
            <span className="gg-go-stat-value score">{score.toLocaleString()}</span>
          </div>
          <div className="gg-go-stat-divider" aria-hidden />
          <div className="gg-go-stat">
            <span className="gg-go-stat-label">BEST</span>
            <span className="gg-go-stat-value best">{displayBest.toLocaleString()}</span>
          </div>
        </div>

        {nameNeeded ? (
          <div className="gg-go-name">
            <label htmlFor="go-name">Display name</label>
            <input
              id="go-name"
              type="text"
              maxLength={NAME_MAX}
              value={name}
              placeholder="Up to 20 characters"
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void saveWithName();
                }
              }}
              onBlur={() => {
                if (isValidName(name)) void saveWithName();
              }}
            />
          </div>
        ) : name ? (
          <p className="gg-go-as">
            as <strong>{name}</strong>
          </p>
        ) : null}

        {submitMsg ? <p className="gg-go-status">{submitMsg}</p> : null}

        <p className="gg-go-challenge">Think you can beat me?</p>
        <button type="button" className="gg-go-btn share" onClick={() => void challengeFriend()}>
          <Share2 size={15} strokeWidth={2.5} aria-hidden />
          CHALLENGE A FRIEND
        </button>
        {shareMsg ? <p className="gg-go-share-status">{shareMsg}</p> : null}

        <button type="button" className="gg-go-btn primary" onClick={restart}>
          RESTART <span aria-hidden>→</span>
        </button>
        <button type="button" className="gg-go-btn ghost" onClick={goToLanding}>
          TITLE SCREEN
        </button>

        <div className="gg-go-hint">
          <span className="gg-go-hint-line" aria-hidden />
          <span>ENTER · RESTART</span>
          <span className="gg-go-hint-line" aria-hidden />
        </div>
      </div>
    </div>
  );
}
