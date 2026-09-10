import { useEffect, useState } from 'react';
import { CircleHelp, Settings, Trophy } from 'lucide-react';
import { unlockAudio } from '../audio/audio';
import {
  ensureProfile,
  isValidName,
  loadProfile,
  NAME_MAX,
  setPlayerName,
} from '../player/profile';
import { useGameStore } from '../store/gameStore';
import { HowTo } from './HowTo';
import { LandingDemo } from './LandingDemo';
import { Leaderboard } from './Leaderboard';
import { LegalDoc, type LegalKind } from './LegalDoc';
import { SettingsDialog } from './SettingsDialog';
import './Landing.css';

export function Landing() {
  const startGame = useGameStore((s) => s.startGame);
  const openSettings = useGameStore((s) => s.openSettings);
  const [howOpen, setHowOpen] = useState(false);
  const [lbOpen, setLbOpen] = useState(false);
  const [legal, setLegal] = useState<LegalKind | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [playerName, setPlayerNameState] = useState(() => loadProfile()?.name ?? '');
  const [nameDraft, setNameDraft] = useState(() => loadProfile()?.name ?? '');
  const [nameError, setNameError] = useState('');
  const [naming, setNaming] = useState(() => !isValidName(loadProfile()?.name ?? ''));

  useEffect(() => {
    void ensureProfile().then((p) => {
      setPlayerNameState(p.name);
      setNameDraft(p.name);
      setNaming(!isValidName(p.name));
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (howOpen || legal || lbOpen || naming) return;
      if (useGameStore.getState().settingsOpen) return;
      if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (!leaving) begin();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [howOpen, legal, lbOpen, naming, leaving]);

  const begin = () => {
    if (leaving) return;
    if (!isValidName(playerName)) {
      setNaming(true);
      return;
    }
    unlockAudio();
    setLeaving(true);
    window.setTimeout(() => {
      startGame();
    }, 420);
  };

  const confirmName = async () => {
    const profile = await setPlayerName(nameDraft);
    if (!profile) {
      setNameError(`Enter a name (1–${NAME_MAX} characters).`);
      return;
    }
    setNameError('');
    setPlayerNameState(profile.name);
    setNaming(false);
  };

  return (
    <div className={`gg-landing${leaving ? ' leaving' : ''}`}>
      <div className="gg-landing-atmosphere" aria-hidden>
        <span className="gg-float tint-3" style={{ left: '8%', top: '18%' }} />
        <span className="gg-float tint-1" style={{ left: '78%', top: '12%' }} />
        <span className="gg-float tint-4" style={{ left: '14%', top: '62%' }} />
        <span className="gg-float tint-2" style={{ left: '86%', top: '58%' }} />
        <span className="gg-float tint-0" style={{ left: '72%', top: '38%' }} />
        <span className="gg-float tint-5" style={{ left: '6%', top: '42%' }} />
      </div>

      <div className="gg-landing-shell">
        <div className="gg-landing-copy">
          <h1 className="gg-landing-title">TETRIF</h1>
          <p className="gg-landing-tagline">You know the blocks. Not the fall.</p>
          <p className="gg-landing-line">Clear lines. Gravity can flip as you play.</p>

          {naming ? (
            <div className="gg-landing-name">
              <label htmlFor="tetrif-name">Display name</label>
              <input
                id="tetrif-name"
                type="text"
                maxLength={NAME_MAX}
                value={nameDraft}
                autoFocus
                autoComplete="nickname"
                placeholder="Up to 20 characters"
                onChange={(e) => {
                  setNameDraft(e.target.value);
                  setNameError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void confirmName();
                  }
                }}
              />
              {nameError ? <p className="gg-landing-name-err">{nameError}</p> : null}
              <button type="button" className="gg-landing-start" onClick={() => void confirmName()}>
                CONTINUE →
              </button>
            </div>
          ) : (
            <div className="gg-landing-cta">
              {playerName ? (
                <p className="gg-landing-hello">
                  Playing as <strong>{playerName}</strong>
                  <button
                    type="button"
                    className="gg-landing-rename"
                    onClick={() => {
                      setNameDraft(playerName);
                      setNaming(true);
                    }}
                  >
                    Change
                  </button>
                </p>
              ) : null}
              <button type="button" className="gg-landing-start" onClick={begin}>
                START →
              </button>
              <p className="gg-landing-enter">Press Enter to Start</p>
            </div>
          )}

          <div className="gg-landing-actions">
            <button type="button" className="gg-landing-link" onClick={() => setHowOpen(true)}>
              <CircleHelp size={14} strokeWidth={2.4} aria-hidden />
              How to Play
            </button>
            <span className="gg-landing-divider" aria-hidden />
            <button type="button" className="gg-landing-link" onClick={openSettings}>
              <Settings size={14} strokeWidth={2.4} aria-hidden />
              Options
            </button>
            <span className="gg-landing-divider" aria-hidden />
            <button type="button" className="gg-landing-link" onClick={() => setLbOpen(true)}>
              <Trophy size={14} strokeWidth={2.4} aria-hidden />
              Leaderboard
            </button>
          </div>
        </div>

        <div className="gg-landing-visual" aria-hidden>
          <LandingDemo />
        </div>
      </div>

      <footer className="gg-landing-footer">
        <p className="gg-landing-legal">
          © 2026 Nagesh Tomer. Tetrif — personal play only.
          <button type="button" onClick={() => setLegal('privacy')}>
            Privacy
          </button>
          <span aria-hidden>·</span>
          <button type="button" onClick={() => setLegal('terms')}>
            Terms
          </button>
        </p>
      </footer>

      <HowTo open={howOpen} onClose={() => setHowOpen(false)} />
      <Leaderboard open={lbOpen} onClose={() => setLbOpen(false)} />
      <LegalDoc kind={legal} onClose={() => setLegal(null)} />
      <SettingsDialog />
    </div>
  );
}
