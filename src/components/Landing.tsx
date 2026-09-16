import { useEffect, useState } from 'react';
import { CircleHelp, Settings, Trophy } from 'lucide-react';
import { unlockAudio } from '../audio/audio';
import { unlockMusic } from '../audio/music';
import {
  ensureProfile,
  isValidName,
  loadProfile,
  NAME_MAX,
  setPlayerName,
} from '../player/profile';
import { formatChallengeBanner, possessiveName, readChallengeInvite, type ChallengeInvite } from '../player/share';
import { useGameStore } from '../store/gameStore';
import { DesktopOnlyNotice, useIsDesktopClient } from './DesktopOnly';
import { HowTo } from './HowTo';
import { LandingDemo } from './LandingDemo';
import { Leaderboard } from './Leaderboard';
import { LegalDoc, type LegalKind } from './LegalDoc';
import { SettingsDialog } from './SettingsDialog';
import './Landing.css';

export function Landing() {
  const startGame = useGameStore((s) => s.startGame);
  const openSettings = useGameStore((s) => s.openSettings);
  const fluidMode = useGameStore((s) => s.fluidMode);
  const setFluidMode = useGameStore((s) => s.setFluidMode);
  const desktop = useIsDesktopClient();
  const [howOpen, setHowOpen] = useState(false);
  const [lbOpen, setLbOpen] = useState(false);
  const [legal, setLegal] = useState<LegalKind | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [playerName, setPlayerNameState] = useState(() => loadProfile()?.name ?? '');
  const [nameDraft, setNameDraft] = useState(() => loadProfile()?.name ?? '');
  const [nameError, setNameError] = useState('');
  const [naming, setNaming] = useState(() => !isValidName(loadProfile()?.name ?? ''));
  const [challenge, setChallenge] = useState<ChallengeInvite | null>(null);

  useEffect(() => {
    let cancelled = false;
    void readChallengeInvite().then((invite) => {
      if (cancelled || !invite) return;
      setChallenge(invite);
      setFluidMode(invite.mode === 'fluid');
    });
    return () => {
      cancelled = true;
    };
  }, [setFluidMode]);

  useEffect(() => {
    void ensureProfile().then((p) => {
      setPlayerNameState(p.name);
      setNameDraft(p.name);
      setNaming(!isValidName(p.name));
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!desktop) return;
      if (howOpen || legal || lbOpen || naming) return;
      if (useGameStore.getState().settingsOpen) return;
      if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (!leaving) begin(useGameStore.getState().fluidMode);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [desktop, howOpen, legal, lbOpen, naming, leaving]);

  const begin = (asFluid: boolean) => {
    if (!desktop || leaving) return;
    if (!isValidName(playerName)) {
      setNaming(true);
      return;
    }
    setFluidMode(asFluid);
    unlockAudio();
    unlockMusic(asFluid ? 'fluid' : 'solid');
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
    <div className={`gg-landing${leaving ? ' leaving' : ''}${!desktop ? ' mobile-gate' : ''}`}>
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
          <p className="gg-landing-tagline">You know the blocks.</p>
          <p className="gg-landing-tagline">Not the fall.</p>
          <p className="gg-landing-line">Clear lines. Gravity can flip as you play.</p>

          {challenge ? (
            <p className="gg-landing-challenge">
              {challenge.player ? (
                <>
                  Beat <strong>{possessiveName(challenge.player)}</strong>{' '}
                  <strong className="gg-landing-challenge-score">
                    {challenge.score.toLocaleString()}
                  </strong>{' '}
                  score in{' '}
                  <strong className="gg-landing-challenge-mode">
                    {challenge.mode === 'fluid' ? 'Fluid' : 'Solid'}
                  </strong>{' '}
                  mode.
                </>
              ) : (
                formatChallengeBanner(challenge)
              )}
            </p>
          ) : null}

          {!desktop ? <DesktopOnlyNotice /> : null}

          {desktop && naming ? (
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
          ) : null}

          {desktop && !naming ? (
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
              <div className="gg-landing-mode-picker">
                <p className="gg-landing-mode-heading">Choose mode</p>
                <div className="gg-landing-modes" role="radiogroup" aria-label="Choose mode">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!fluidMode}
                    className={`gg-landing-mode-card solid${!fluidMode ? ' selected' : ''}`}
                    onClick={() => setFluidMode(false)}
                  >
                    <span className="gg-landing-mode-icon solid" aria-hidden>
                      <i /><i /><i /><i />
                    </span>
                    <span className="gg-landing-mode-copy">
                      <span className="gg-landing-mode-name">Solid</span>
                      <span className="gg-landing-mode-desc">Strategic · Grid-based</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={fluidMode}
                    className={`gg-landing-mode-card fluid${fluidMode ? ' selected' : ''}`}
                    onClick={() => setFluidMode(true)}
                  >
                    <span className="gg-landing-mode-icon fluid" aria-hidden>
                      <i /><i /><i />
                    </span>
                    <span className="gg-landing-mode-copy">
                      <span className="gg-landing-mode-name">Fluid</span>
                      <span className="gg-landing-mode-desc">Reactive · Free-flowing</span>
                    </span>
                  </button>
                </div>
                <button
                  type="button"
                  className={`gg-landing-start${fluidMode ? ' fluid-cta' : ''}`}
                  onClick={() => begin(fluidMode)}
                >
                  PLAY →
                </button>
                <p className="gg-landing-enter">
                  Press Enter to PLAY
                </p>
              </div>
            </div>
          ) : null}

          {desktop ? (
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
          ) : null}
        </div>

        {desktop ? (
          <div className="gg-landing-visual">
            <div className="gg-landing-visual-stack">
              <div className="gg-landing-demo-wrap" aria-hidden>
                <LandingDemo />
              </div>
              <p className="gg-landing-visual-caption">Same blocks, a whole new challenge.</p>
            </div>
          </div>
        ) : null}
      </div>

      <footer className="gg-landing-footer">
        {desktop ? (
          <p className="gg-landing-feedback">
            Love the game? I’d love to hear from you.{' '}
            <a href="mailto:nst321888@gmail.com?subject=TETRIF%20feedback">Send feedback</a>
          </p>
        ) : null}
        <p className="gg-landing-legal">
          © 2026 Nagesh Tomer. Tetrif — personal play only.
          <button type="button" onClick={() => setLegal('privacy')}>
            Privacy
          </button>
          <span aria-hidden>·</span>
          <button type="button" onClick={() => setLegal('terms')}>
            Terms
          </button>
          <span aria-hidden>·</span>
          <button type="button" onClick={() => setLegal('music')}>
            Music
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
