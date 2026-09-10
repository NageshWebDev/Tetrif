import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  fetchLeaderboard,
  hasGlobalLeaderboard,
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
  const [board, setBoard] = useState<LeaderboardBoard | null>(null);
  const [loading, setLoading] = useState(false);
  const year = new Date().getFullYear();

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    fetchLeaderboard(year).then((b) => {
      if (!cancelled) {
        setBoard(b);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, year]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="gg-overlay" role="dialog" aria-modal="true" aria-label="Leaderboard">
      <div className="gg-overlay-card gg-lb-card">
        <div className="gg-overlay-brand">TETRIF</div>
        <div className="gg-overlay-title">TOP 100 · {year}</div>
        <p className="gg-lb-source">
          {board?.source === 'global'
            ? 'Global board'
            : hasGlobalLeaderboard()
              ? 'Offline — showing this device'
              : 'This device (set VITE_LEADERBOARD_URL for global)'}
        </p>

        <div className="gg-lb-list">
          {loading && <p className="gg-lb-empty">Loading…</p>}
          {!loading && (!board || board.entries.length === 0) && (
            <p className="gg-lb-empty">No scores yet. Be the first.</p>
          )}
          {!loading &&
            board?.entries.map((e, i) => (
              <Row key={`${e.id}-${e.at}`} rank={i + 1} entry={e} />
            ))}
        </div>

        <button type="button" className="gg-overlay-btn ghost" onClick={onClose}>
          CLOSE
        </button>
      </div>
    </div>,
    document.body,
  );
}

function Row({ rank, entry }: { rank: number; entry: LeaderboardEntry }) {
  return (
    <div className="gg-lb-row">
      <span className="gg-lb-rank">{rank}</span>
      <span className="gg-lb-name" title={entry.name}>
        {entry.name}
      </span>
      <span className="gg-lb-score">{entry.score.toLocaleString()}</span>
    </div>
  );
}
