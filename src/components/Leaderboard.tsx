import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Crown, X } from 'lucide-react';
import {
  fetchLeaderboard,
  hasGlobalLeaderboard,
  type BoardMode,
  type LeaderboardBoard,
  type LeaderboardEntry,
} from '../player/leaderboard';
import './Overlay.css';
import './Leaderboard.css';

type Props = {
  open: boolean;
  onClose: () => void;
};

export function Leaderboard({ open, onClose }: Props) {
  const [mode, setMode] = useState<BoardMode>('solid');
  const [board, setBoard] = useState<LeaderboardBoard | null>(null);
  const [loading, setLoading] = useState(false);
  const year = new Date().getFullYear();
  const modeLabel = mode === 'solid' ? 'Solid' : 'Fluid';

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    fetchLeaderboard(year, mode).then((b) => {
      if (!cancelled) {
        setBoard(b);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, year, mode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const empty = !loading && (!board || board.entries.length === 0);
  const hasRows = !loading && !!board && board.entries.length > 0;

  return createPortal(
    <div className="gg-overlay gg-neon-overlay" role="dialog" aria-modal="true" aria-label="Leaderboard">
      <div className="gg-lb-card">
        <span className="gg-neon-piece t" aria-hidden />
        <span className="gg-neon-piece o" aria-hidden />
        <span className="gg-neon-piece l" aria-hidden />
        <span className="gg-neon-piece s" aria-hidden />

        <button type="button" className="gg-lb-close" onClick={onClose} aria-label="Close">
          <X size={18} strokeWidth={2.4} aria-hidden />
        </button>

        <div className="gg-lb-brand">TETRIF</div>
        <h2 className="gg-lb-title">
          <span className="gg-lb-title-grad">TOP 100</span>
          <span className="gg-lb-title-sep" aria-hidden>
            ·
          </span>
          <span className="gg-lb-title-year">{year}</span>
        </h2>
        <p className="gg-lb-tagline">Best players. Four directions.</p>

        <div className="gg-lb-tabs" role="tablist" aria-label="Leaderboard mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'solid'}
            className={`gg-lb-tab solid${mode === 'solid' ? ' active' : ''}`}
            onClick={() => setMode('solid')}
          >
            <span className="gg-lb-tab-icon solid" aria-hidden>
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="gg-lb-tab-copy">
              <span className="gg-lb-tab-name">SOLID</span>
              <span className="gg-lb-tab-desc">Strategic · Grid-based</span>
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'fluid'}
            className={`gg-lb-tab fluid${mode === 'fluid' ? ' active' : ''}`}
            onClick={() => setMode('fluid')}
          >
            <span className="gg-lb-tab-icon fluid" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <span className="gg-lb-tab-copy">
              <span className="gg-lb-tab-name">FLUID</span>
              <span className="gg-lb-tab-desc">Reactive · Free-flowing</span>
            </span>
          </button>
        </div>

        <p className="gg-lb-source">
          {board?.source === 'global'
            ? 'Global board'
            : hasGlobalLeaderboard()
              ? 'Offline — showing this device'
              : 'This device'}
        </p>

        <div className={`gg-lb-body${empty ? ' empty' : ''}`}>
          {loading && <p className="gg-lb-loading">Loading…</p>}

          {empty && (
            <div className="gg-lb-empty">
              <div className="gg-lb-empty-art" aria-hidden>
                <span className="gg-lb-empty-block left" />
                <span className="gg-lb-trophy">
                  <svg viewBox="0 0 64 64" fill="none">
                    <path
                      d="M18 14h28v8c0 8-6 14-14 14S18 30 18 22V14z"
                      stroke="url(#lbTrophy)"
                      strokeWidth="2.4"
                    />
                    <path d="M22 14H14v4c0 5 3 8 8 9" stroke="url(#lbTrophy)" strokeWidth="2.4" />
                    <path d="M42 14h8v4c0 5-3 8-8 9" stroke="url(#lbTrophy)" strokeWidth="2.4" />
                    <path d="M32 36v8" stroke="url(#lbTrophy)" strokeWidth="2.4" />
                    <path d="M22 50h20v4H22z" stroke="url(#lbTrophy)" strokeWidth="2.4" />
                    <path
                      d="M32 22l1.4 2.8 3.1.4-2.2 2.2.5 3.1L32 28.8l-2.8 1.7.5-3.1-2.2-2.2 3.1-.4L32 22z"
                      fill="url(#lbTrophy)"
                    />
                    <defs>
                      <linearGradient id="lbTrophy" x1="14" y1="14" x2="50" y2="54">
                        <stop stopColor="#7af6ff" />
                        <stop offset="1" stopColor="#e14bff" />
                      </linearGradient>
                    </defs>
                  </svg>
                </span>
                <span className="gg-lb-empty-block right" />
                <span className="gg-lb-spark a" />
                <span className="gg-lb-spark b" />
                <span className="gg-lb-spark c" />
              </div>
              <p className="gg-lb-empty-title">No {modeLabel} scores yet.</p>
              <p className="gg-lb-empty-sub">Set the first score and claim #1.</p>
            </div>
          )}

          {hasRows && (
            <div className="gg-lb-list">
              <div className="gg-lb-head" aria-hidden>
                <span className="gg-lb-rank">#</span>
                <span className="gg-lb-name">Player</span>
                <span className="gg-lb-score">Score</span>
                <span className="gg-lb-date">Date</span>
              </div>
              {board!.entries.map((e, i) => (
                <Row key={`${e.id}-${e.at}`} rank={i + 1} entry={e} />
              ))}
            </div>
          )}
        </div>

        <div className="gg-lb-footer">
          <span className="gg-lb-esc">
            <kbd>ESC</kbd> Close
          </span>
          <span className="gg-lb-foot-brand">
            <strong>TETRIF</strong>
            <em>PLAY DIFFERENT</em>
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function formatDate(at: number): string {
  if (!Number.isFinite(at) || at <= 0) return '—';
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function Row({ rank, entry }: { rank: number; entry: LeaderboardEntry }) {
  const date = formatDate(entry.at);
  const whenFull =
    Number.isFinite(entry.at) && entry.at > 0
      ? new Date(entry.at).toLocaleString()
      : undefined;
  const crowned = rank <= 3;

  return (
    <div className={`gg-lb-row${crowned ? ` top-${rank}` : ''}`}>
      <span className="gg-lb-rank" aria-label={`Rank ${rank}`}>
        <span className="gg-lb-rank-num">{rank}</span>
        {crowned && <Crown className="gg-lb-crown" size={14} strokeWidth={2.5} aria-hidden />}
      </span>
      <span className="gg-lb-name" title={entry.name}>
        {entry.name}
      </span>
      <span className="gg-lb-score">{entry.score.toLocaleString()}</span>
      <time
        className="gg-lb-date"
        dateTime={whenFull ? new Date(entry.at).toISOString() : undefined}
        title={whenFull}
      >
        {date}
      </time>
    </div>
  );
}
