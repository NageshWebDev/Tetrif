import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './HowTo.css';
import './Overlay.css';

type Props = {
  open: boolean;
  onClose: () => void;
};

type HowPage = {
  step: string;
  title: string;
  body: ReactNode;
};

const PAGES: HowPage[] = [
  {
    step: '1 · Fall',
    title: 'Pieces fall with gravity',
    body: (
      <>
        <p>
          Tetrif is <strong>desktop / laptop only</strong> for now — a keyboard is required. It is
          not available on mobile phones or tablets yet.
        </p>
        <p>
          Pieces enter from the edge <em>opposite</em> gravity — from the top when falling{' '}
          <strong>↓</strong>, from the bottom when falling <strong>↑</strong>.
        </p>
        <p>
          When a piece can no longer move toward gravity, it locks in place and the next piece
          starts its fall.
        </p>
      </>
    ),
  },
  {
    step: '2 · Steer',
    title: 'Move, rotate, drop',
    body: (
      <>
        <p>
          <kbd>←</kbd> <kbd>→</kbd> move across the board. <kbd>↑</kbd> / <kbd>↓</kbd> soft-drop
          along the current gravity. Soft-drop always follows <em>current</em> gravity — not
          screen-down.
        </p>
        <p>
          <kbd>Z</kbd> and <kbd>X</kbd> rotate. <kbd>Space</kbd> hard-drops as far as possible in
          the gravity direction, locking at the landing outline.
        </p>
      </>
    ),
  },
  {
    step: '3 · Gravity',
    title: 'Sometimes it flips',
    body: (
      <>
        <p>
          Pieces fall with the current gravity. After you place several pieces, gravity may reverse
          — stay ready.
        </p>
        <p>
          Gravity is only <strong>↓ down</strong> or <strong>↑ up</strong>. When it flips, new
          pieces enter from the opposite side. Level and fall speed do <strong>not</strong> change
          on a flip — they rise with lines cleared.
        </p>
      </>
    ),
  },
  {
    step: '4 · Clear',
    title: 'Lines & crush',
    body: (
      <>
        <p>
          Fill a full row across the board to clear it and score —{' '}
          <strong>100 × level</strong> per line (Classic is 8 cells wide; Quick and Pro use
          different widths). Cascades after a pack can chain more clears. Level rises every{' '}
          <strong>6 lines</strong> cleared, which also speeds up the fall. Clear the{' '}
          <strong>entire board</strong> for a perfect-clear bonus, full meters, and a big score
          popup.
        </p>
        <p>
          If packing presses blocks into a full vertical wall along gravity, the run ends — that
          crush means nowhere left to fall.
        </p>
      </>
    ),
  },
  {
    step: '5 · Bomb',
    title: 'Create space',
    body: (
      <>
        <p>
          Cleared lines charge Bomb (up to <strong>10</strong>). When ready, press <kbd>J</kbd> to
          deploy a single-cell orb that phases through blocks.
        </p>
        <p>
          Steer it, then press <kbd>J</kbd> again to destroy a <strong>3×3</strong> area. Charge is
          spent on deploy.
        </p>
      </>
    ),
  },
  {
    step: '6 · Flip',
    title: 'Reverse gravity',
    body: (
      <>
        <p>
          Cleared lines also charge Flip (up to <strong>10</strong>). Press <kbd>K</kbd> when ready
          to reverse gravity immediately — same flip as the automatic schedule.
        </p>
        <p>
          If a piece is still falling, Flip queues until that piece locks (one queue max). Charge is
          spent when the flip happens. Using Flip resets only the Flip meter.
        </p>
      </>
    ),
  },
  {
    step: '7 · Slow',
    title: 'Half speed',
    body: (
      <>
        <p>
          Cleared lines also charge Slow (up to <strong>10</strong>). Press <kbd>L</kbd> when ready
          — the next <strong>3</strong> pieces fall at half speed.
        </p>
        <p>
          Using a power resets only that power. Slow does not stack; charge can rebuild while Slow
          is still active, then press <kbd>L</kbd> again after it ends.
        </p>
      </>
    ),
  },
  {
    step: '8 · Options',
    title: 'Tune the rules',
    body: (
      <>
        <p>
          Open Options from the header (the game pauses while it is open). Change board preset
          (Quick / Classic / Pro), Blitz fall speed, and how blocks behave after they lock.
        </p>
        <p>
          <strong>Fluid</strong> packs toward gravity on every lock and on a gravity flip.{' '}
          <strong>Solid</strong> stays put on lock until a line clears — a gravity flip still settles
          the board. The board stays portrait (Classic: 8×14). Own high score per board preset.
        </p>
      </>
    ),
  },
  {
    step: '9 · Keys',
    title: 'Quick reference',
    body: (
      <>
        <ul className="gg-how-key-list">
          <li>
            <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> — move / soft-drop
          </li>
          <li>
            <kbd>Z</kbd> / <kbd>X</kbd> — rotate
          </li>
          <li>
            <kbd>Space</kbd> — hard drop
          </li>
          <li>
            <kbd>J</kbd> Bomb · <kbd>K</kbd> Flip · <kbd>L</kbd> Slow
          </li>
          <li>
            <kbd>Esc</kbd> — pause / resume
          </li>
          <li>
            <kbd>Enter</kbd> — restart on game over
          </li>
        </ul>
        <p>
          After Game Over, <strong>Challenge a friend</strong> shares your score, mode, and name.
          Friends need a <strong>PC or laptop</strong> to play — phones and tablets only show the
          desktop-only notice for now.
        </p>
        <p className="gg-how-tagline">You know the blocks. Not the fall.</p>
      </>
    ),
  },
];

export function HowTo({ open, onClose }: Props) {
  const [page, setPage] = useState(0);
  const last = PAGES.length - 1;
  const current = PAGES[page] ?? PAGES[0];

  useEffect(() => {
    if (open) setPage(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (page >= last) onClose();
        else setPage((p) => Math.min(last, p + 1));
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setPage((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose, page, last]);

  if (!open) return null;

  const isLast = page >= last;

  return createPortal(
    <div
      className="gg-overlay gg-neon-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gg-how-title"
      onClick={onClose}
    >
      <div
        className="gg-overlay-card gg-neon-card gg-how-card"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="gg-neon-piece t" aria-hidden />
        <span className="gg-neon-piece o" aria-hidden />
        <span className="gg-neon-piece l" aria-hidden />
        <span className="gg-neon-piece s" aria-hidden />
        <div className="gg-overlay-brand">TETRIF</div>
        <h2 id="gg-how-title" className="gg-overlay-title">
          HOW TO PLAY
        </h2>

        <p className="gg-how-progress" aria-live="polite">
          {page + 1} / {PAGES.length}
        </p>

        <div className="gg-how-page" key={page}>
          <p className="gg-how-step">{current.step}</p>
          <h3 className="gg-how-page-title">{current.title}</h3>
          <div className="gg-how-body gg-theme-scroll">{current.body}</div>
        </div>

        <div className="gg-how-dots" role="tablist" aria-label="How to play pages">
          {PAGES.map((p, i) => (
            <button
              key={p.step}
              type="button"
              role="tab"
              aria-selected={i === page}
              aria-label={`Page ${i + 1}: ${p.title}`}
              className={`gg-how-dot${i === page ? ' on' : ''}`}
              onClick={() => setPage(i)}
            />
          ))}
        </div>

        <div className="gg-how-nav">
          <button
            type="button"
            className="gg-overlay-btn ghost"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            PREVIOUS
          </button>
          {isLast ? (
            <button type="button" className="gg-overlay-btn" onClick={onClose}>
              GOT IT
            </button>
          ) : (
            <button
              type="button"
              className="gg-overlay-btn"
              onClick={() => setPage((p) => Math.min(last, p + 1))}
            >
              NEXT
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
