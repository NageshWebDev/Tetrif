import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { boardLayout, boardRows, boardCols, REF_BOARD_PX, type Block } from '../game';
import { activePiecePreview, ghostLandingPreview, useGameStore } from '../store/gameStore';
import { GameCell } from './GameCell';
import './Board.css';

/** @deprecated Prefer layout width/height — kept for callers expecting a constant. */
export const BOARD_PX = REF_BOARD_PX;

export function Board() {
  const board = useGameStore((s) => s.board);
  const phase = useGameStore((s) => s.phase);
  const activePiece = useGameStore((s) => s.activePiece);
  const hardDrop = useGameStore((s) => s.hardDrop);
  const gravityAnim = useGameStore((s) => s.gravityAnim);
  const boardFlip = useGameStore((s) => s.boardFlip);
  const clearAnim = useGameStore((s) => s.clearAnim);
  const explodeAnim = useGameStore((s) => s.explodeAnim);
  const boardShake = useGameStore((s) => s.boardShake);
  const debugToggleCell = useGameStore((s) => s.debugToggleCell);
  const debugOpen = useGameStore((s) => s.debugOpen);
  const feedback = useGameStore((s) => s.feedback);
  const comboFlash = useGameStore((s) => s.comboFlash);
  const gravityFlash = useGameStore((s) => s.gravityFlash);

  const bombOrb = useGameStore((s) => s.bombOrb);
  const bombBoundaryEndsAt = useGameStore((s) => s.bombBoundaryEndsAt);
  const slowActive = useGameStore((s) => s.slowPiecesRemaining > 0);

  const [justDropped, setJustDropped] = useState(false);
  const dropFlashTimer = useRef<number | null>(null);

  const rows = boardRows(board);
  const cols = boardCols(board);
  const layout = useMemo(() => boardLayout(rows, cols), [rows, cols]);
  const { cell, pad, stride, widthPx, heightPx } = layout;

  const falling = phase === 'placing' ? activePiecePreview(activePiece) : null;
  const ghost =
    phase === 'placing' ? ghostLandingPreview(board, activePiece) : null;
  const fallingKeys = useMemo(() => {
    if (!falling) return null;
    return new Set(falling.cells.map((p) => `${p.row},${p.col}`));
  }, [falling]);
  const ghostKeys = useMemo(() => {
    if (!ghost) return null;
    return new Set(ghost.cells.map((p) => `${p.row},${p.col}`));
  }, [ghost]);
  const bombUrgent =
    bombOrb?.atBoundary === true || bombBoundaryEndsAt != null;

  const cellCenter = (row: number, col: number) => ({
    x: pad + col * stride + cell / 2,
    y: pad + row * stride + cell / 2,
  });

  const cellFromLocal = (x: number, y: number): { row: number; col: number } | null => {
    const col = Math.floor((x - pad) / stride);
    const row = Math.floor((y - pad) / stride);
    if (row < 0 || col < 0 || row >= rows || col >= cols) return null;
    return { row, col };
  };

  const clearingIds = useMemo(() => {
    if (!clearAnim) return new Set<string>();
    const ids = new Set<string>();
    const rowSet = new Set(clearAnim.lines.rows);
    const colSet = new Set(clearAnim.lines.cols);
    const br = boardRows(clearAnim.board);
    const bc = boardCols(clearAnim.board);
    for (let r = 0; r < br; r++) {
      for (let c = 0; c < bc; c++) {
        const cellBlock = clearAnim.board[r][c];
        if (cellBlock && (rowSet.has(r) || colSet.has(c))) ids.add(cellBlock.id);
      }
    }
    return ids;
  }, [clearAnim]);

  const explodeKeys = useMemo(() => {
    if (!explodeAnim) return null;
    return new Set(explodeAnim.cells.map((p) => `${p.row},${p.col}`));
  }, [explodeAnim]);

  const animBlocks = useMemo(() => {
    if (!gravityAnim) return null;
    const { from, to, durationMs } = gravityAnim;
    const fr = boardRows(from);
    const fc = boardCols(from);
    const dest = new Map<string, { row: number; col: number }>();
    const tr = boardRows(to);
    const tc = boardCols(to);
    for (let r = 0; r < tr; r++) {
      for (let c = 0; c < tc; c++) {
        const cellBlock = to[r][c];
        if (cellBlock) dest.set(cellBlock.id, { row: r, col: c });
      }
    }
    const items: Array<{
      id: string;
      tint: number;
      from: { x: number; y: number };
      to: { x: number; y: number };
      durationMs: number;
    }> = [];
    for (let r = 0; r < fr; r++) {
      for (let c = 0; c < fc; c++) {
        const cellBlock = from[r][c];
        if (!cellBlock) continue;
        const d = dest.get(cellBlock.id);
        if (!d) continue;
        const a = cellCenter(r, c);
        const b = cellCenter(d.row, d.col);
        const dist = Math.abs(d.row - r) + Math.abs(d.col - c);
        const dur =
          durationMs === 0 ? 0 : Math.min(durationMs, Math.max(180, 150 + dist * 30));
        items.push({
          id: cellBlock.id,
          tint: cellBlock.tint,
          from: a,
          to: b,
          durationMs: dur,
        });
      }
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gravityAnim, cell, pad, stride]);

  const layerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!animBlocks || !layerRef.current) return;
    const nodes = layerRef.current.querySelectorAll<HTMLElement>('.gg-flying');
    nodes.forEach((node) => {
      void node.offsetWidth;
      node.style.transform = `translate(${node.dataset.tx}px, ${node.dataset.ty}px) translate(-50%, -50%)`;
    });
  }, [animBlocks]);

  useEffect(() => {
    return () => {
      if (dropFlashTimer.current) window.clearTimeout(dropFlashTimer.current);
    };
  }, []);

  const displayBoard: (Block | null)[][] =
    explodeAnim?.board ??
    clearAnim?.board ??
    (gravityAnim ? gravityAnim.from : board);

  const onBoardClick = (e: MouseEvent<HTMLDivElement>) => {
    if (phase === 'flipping') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const hit = cellFromLocal(e.clientX - rect.left, e.clientY - rect.top);
    if (!hit) return;

    if (debugOpen && e.shiftKey) {
      debugToggleCell(hit.row, hit.col);
      return;
    }
    if (phase !== 'placing' || !activePiece) return;

    if (hardDrop()) {
      setJustDropped(true);
      if (dropFlashTimer.current) window.clearTimeout(dropFlashTimer.current);
      dropFlashTimer.current = window.setTimeout(() => setJustDropped(false), 160);
    }
  };

  const arrow = gravityFlash === 'up' ? '↑' : gravityFlash === 'down' ? '↓' : null;
  const flipping = phase === 'flipping' || boardFlip != null;
  const flipDir = boardFlip?.direction ?? gravityFlash;
  const flipMs = boardFlip?.durationMs ?? 320;
  const clearIntensity = clearAnim
    ? Math.max(1, Math.min(4, clearAnim.intensity ?? clearAnim.lines.rows.length))
    : 0;
  const clearDur = clearAnim?.durationMs ?? 280;

  const clearParticles = useMemo(() => {
    if (!clearAnim) return [] as Array<{ key: string; left: number; top: number; dx: number; dy: number }>;
    const rowSet = new Set(clearAnim.lines.rows);
    const items: Array<{ key: string; left: number; top: number; dx: number; dy: number }> = [];
    const perCell = clearIntensity >= 4 ? 2 : 1;
    const br = boardRows(clearAnim.board);
    const bc = boardCols(clearAnim.board);
    for (let r = 0; r < br; r++) {
      if (!rowSet.has(r)) continue;
      for (let c = 0; c < bc; c++) {
        if (!clearAnim.board[r][c]) continue;
        for (let p = 0; p < perCell; p++) {
          const angle = ((c * 37 + r * 17 + p * 53) % 360) * (Math.PI / 180);
          const dist = 6 + ((c + r + p) % 5) * 2 + clearIntensity;
          items.push({
            key: `p-${r}-${c}-${p}`,
            left: pad + c * stride + cell / 2,
            top: pad + r * stride + cell / 2,
            dx: Math.cos(angle) * dist,
            dy: Math.sin(angle) * dist - 4,
          });
        }
      }
    }
    return items;
  }, [clearAnim, clearIntensity, pad, stride, cell]);

  const scorePopStyle = useMemo(() => {
    if (!clearAnim?.lines.rows.length) {
      return undefined;
    }
    const rowsCleared = clearAnim.lines.rows;
    const midRow = rowsCleared.reduce((a, b) => a + b, 0) / rowsCleared.length;
    return {
      top: pad + midRow * stride + cell * 0.15,
      left: '50%',
    } as const;
  }, [clearAnim, pad, stride, cell]);

  return (
    <div
      className={`gg-board-wrap ${boardShake ? 'shake' : ''} ${justDropped ? 'just-dropped' : ''}${flipping ? ` flipping flip-${flipDir}` : ''}${slowActive ? ' slow-active' : ''}${clearIntensity ? ` clear-fx clear-fx-${clearIntensity}` : ''}`}
    >
      {gravityFlash && arrow && (
        <div className="gg-gravity-banner" key={gravityFlash}>
          <span>GRAVITY</span>
          <strong>{arrow}</strong>
        </div>
      )}
      {comboFlash && (
        <div className={`gg-combo-flash${clearIntensity >= 4 ? ' gg-combo-tetrif' : ''}`} key={`${comboFlash}-${feedback?.id ?? 0}`}>
          {comboFlash}
        </div>
      )}
      {feedback && (
        <div
          className={`gg-score-pop${clearIntensity >= 3 ? ' gg-score-pop-strong' : ''}${clearIntensity >= 4 ? ' gg-score-pop-tetrif' : ''}`}
          key={feedback.id}
          style={scorePopStyle}
        >
          {feedback.text}
        </div>
      )}

      <div
        className={`gg-board ${
          phase === 'placing' && (activePiece || bombOrb) ? 'placing falling' : ''
        }${flipping ? ' flip-pulse' : ''}${clearIntensity ? ` clearing-board` : ''}`}
        style={{
          width: widthPx,
          height: heightPx,
          ['--flip-ms' as string]: `${flipMs}ms`,
          ['--clear-ms' as string]: `${clearDur}ms`,
        }}
        onClick={onBoardClick}
      >
        {flipping ? <div className="gg-flip-sweep" aria-hidden /> : null}

        {clearAnim?.lines.rows.map((r) => (
          <div
            key={`sweep-${r}-${clearAnim.durationMs}`}
            className="gg-row-clear-band"
            style={{
              left: pad,
              top: pad + r * stride,
              width: cols * stride - (stride - cell),
              height: cell,
            }}
            aria-hidden
          >
            <div className="gg-row-clear-sweep" />
          </div>
        ))}

        {Array.from({ length: rows }, (_, row) =>
          Array.from({ length: cols }, (_, col) => {
            const block = displayBoard[row]?.[col] ?? null;
            const key = `${row},${col}`;
            const fallingHere = fallingKeys?.has(key) ?? false;
            const ghostHere = !fallingHere && (ghostKeys?.has(key) ?? false);
            const isClearing = block && clearingIds.has(block.id);
            const isExploding = explodeKeys?.has(key) ?? false;
            const hideForFly = gravityAnim && block;
            const isBombCell =
              bombOrb != null && bombOrb.row === row && bombOrb.col === col;

            return (
              <div
                key={`${row}-${col}`}
                className={[
                  'gg-cell',
                  fallingHere ? 'falling-cell' : '',
                  isClearing ? 'clearing cell-clearing' : '',
                  isExploding ? 'clearing exploding' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{
                  width: cell,
                  height: cell,
                  left: pad + col * stride,
                  top: pad + row * stride,
                }}
                aria-hidden
              >
                {block && !hideForFly && !isClearing && !isExploding && (
                  <GameCell tint={block.tint} />
                )}
                {block && (isClearing || isExploding) && (
                  <GameCell
                    tint={block.tint}
                    className={`${isClearing ? 'clear-pop' : 'pop-out'}${isExploding ? ' bomb-blast' : ''}`}
                  />
                )}
                {fallingHere && !block && (
                  <GameCell tint={falling?.tint ?? 0} className="falling-active" />
                )}
                {ghostHere && !block && (
                  <div
                    className={`gg-ghost landing tint-${ghost?.tint ?? 0}`}
                  />
                )}
                {isBombCell && (
                  <div
                    className={`gg-bomb-orb${bombUrgent ? ' urgent' : ''}`}
                    aria-label="Bomb"
                  />
                )}
              </div>
            );
          }),
        )}

        {animBlocks && (
          <div className="gg-fly-layer" ref={layerRef}>
            {animBlocks.map((b) => (
              <div
                key={b.id}
                className={`gg-flying gg-block tint-${b.tint}`}
                data-tx={b.to.x}
                data-ty={b.to.y}
                style={{
                  width: cell,
                  height: cell,
                  left: 0,
                  top: 0,
                  transform: `translate(${b.from.x}px, ${b.from.y}px) translate(-50%, -50%)`,
                  transition: `transform ${b.durationMs}ms cubic-bezier(0.22, 0.61, 0.36, 1)`,
                }}
              />
            ))}
          </div>
        )}

        {clearParticles.map((p) => (
          <span
            key={p.key}
            className="gg-clear-spark"
            style={{
              left: p.left,
              top: p.top,
              ['--sx' as string]: `${p.dx}px`,
              ['--sy' as string]: `${p.dy}px`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
