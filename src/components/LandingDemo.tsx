import { useEffect, useMemo, useRef, useState } from 'react';
import {
  applyGravity,
  boardLayout,
  clearCompletedLines,
  createDefaultBoard,
  findClearableLines,
  findSpawnOrigin,
  getPieceDef,
  placePiece,
  tryFallStep,
  type ActivePiece,
  type Board,
  type GravityDirection,
} from '../game';
import { GameCell } from './GameCell';
import './Board.css';
import './LandingDemo.css';

type DemoPhase =
  | 'hold'
  | 'falling'
  | 'locking'
  | 'clearing'
  | 'flipping'
  | 'packing'
  | 'done';

type FlyingBlock = {
  id: string;
  tint: number;
  from: { x: number; y: number };
  to: { x: number; y: number };
  durationMs: number;
};

const FALL_MS = 95;
const CLEAR_MS = 280;
const FLIP_MS = 420;
const PACK_MS = 520;
const HOLD_START_MS = 450;
const HOLD_END_MS = 1400;
const LOOP_GAP_MS = 700;

function preferReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Believable mid-game board from real tetromino placements. */
function buildInitialBoard(): Board {
  let b = createDefaultBoard();
  b = placePiece(b, getPieceDef('O').cells, 12, 0, 4);
  b = placePiece(b, getPieceDef('I').cells, 13, 2, 1);
  b = placePiece(b, getPieceDef('L').cells, 10, 0, 5);
  b = placePiece(b, getPieceDef('J').cells, 11, 5, 2);
  b = placePiece(b, getPieceDef('T').cells, 9, 3, 3);
  return b;
}

function spawnActive(
  board: Board,
  defId: string,
  tint: number,
  fallDir: GravityDirection,
): ActivePiece | null {
  const def = getPieceDef(defId);
  const spawn = findSpawnOrigin(board, def.cells, fallDir);
  if (!spawn) return null;
  return {
    instanceId: `demo-${defId}-${fallDir}`,
    defId,
    cells: def.cells,
    tint,
    originRow: spawn[0],
    originCol: spawn[1],
    fallDir,
  };
}

function activeCells(active: ActivePiece): Array<{ row: number; col: number }> {
  return active.cells.map(([dr, dc]) => ({
    row: active.originRow + dr,
    col: active.originCol + dc,
  }));
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('aborted', 'AbortError'));
      return;
    }
    const t = window.setTimeout(() => resolve(), ms);
    signal.addEventListener(
      'abort',
      () => {
        window.clearTimeout(t);
        reject(new DOMException('aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

function cellCenter(
  row: number,
  col: number,
  pad: number,
  stride: number,
  cell: number,
) {
  return {
    x: pad + col * stride + cell / 2,
    y: pad + row * stride + cell / 2,
  };
}

function buildFlying(
  from: Board,
  to: Board,
  pad: number,
  stride: number,
  cell: number,
  durationMs: number,
): FlyingBlock[] {
  const dest = new Map<string, { row: number; col: number }>();
  for (let r = 0; r < to.length; r++) {
    for (let c = 0; c < to[r].length; c++) {
      const block = to[r][c];
      if (block) dest.set(block.id, { row: r, col: c });
    }
  }
  const items: FlyingBlock[] = [];
  for (let r = 0; r < from.length; r++) {
    for (let c = 0; c < from[r].length; c++) {
      const block = from[r][c];
      if (!block) continue;
      const d = dest.get(block.id);
      if (!d) continue;
      const a = cellCenter(r, c, pad, stride, cell);
      const b = cellCenter(d.row, d.col, pad, stride, cell);
      if (a.x === b.x && a.y === b.y) continue;
      const dist = Math.abs(d.row - r) + Math.abs(d.col - c);
      items.push({
        id: block.id,
        tint: block.tint,
        from: a,
        to: b,
        durationMs: Math.min(durationMs, Math.max(180, 140 + dist * 28)),
      });
    }
  }
  return items;
}

type DemoState = {
  board: Board;
  active: ActivePiece | null;
  gravity: GravityDirection;
  phase: DemoPhase;
  clearingRows: number[];
  flying: FlyingBlock[] | null;
  reduced: boolean;
};

function staticShowcaseBoard(): Board {
  let b = createDefaultBoard();
  b = placePiece(b, getPieceDef('O').cells, 11, 1, 4);
  b = placePiece(b, getPieceDef('T').cells, 10, 3, 3);
  b = placePiece(b, getPieceDef('I').cells, 13, 2, 0);
  b = placePiece(b, getPieceDef('L').cells, 9, 0, 5);
  b = placePiece(b, getPieceDef('J').cells, 8, 5, 1);
  return b;
}

export function LandingDemo() {
  const layout = useMemo(() => boardLayout(14, 8), []);
  const { cell, pad, stride, widthPx, heightPx } = layout;
  const flyLayerRef = useRef<HTMLDivElement>(null);

  const [state, setState] = useState<DemoState>(() => {
    const reduced = preferReducedMotion();
    return {
      board: reduced ? staticShowcaseBoard() : buildInitialBoard(),
      active: null,
      gravity: 'down',
      phase: 'hold',
      clearingRows: [],
      flying: null,
      reduced,
    };
  });

  useEffect(() => {
    if (preferReducedMotion()) return;
    const ac = new AbortController();
    const { signal } = ac;

    const run = async () => {
      try {
        while (!signal.aborted) {
          let board = buildInitialBoard();
          setState({
            board,
            active: null,
            gravity: 'down',
            phase: 'hold',
            clearingRows: [],
            flying: null,
            reduced: false,
          });
          await wait(HOLD_START_MS, signal);

          // 1) T falls down
          let active = spawnActive(board, 'T', 3, 'down');
          if (!active) break;
          setState((s) => ({ ...s, active, phase: 'falling', gravity: 'down' }));

          while (true) {
            await wait(FALL_MS, signal);
            const next = tryFallStep(board, active);
            if (!next) break;
            active = { ...active, ...next };
            setState((s) => ({ ...s, active }));
          }

          // 2) Lock
          setState((s) => ({ ...s, phase: 'locking' }));
          await wait(120, signal);
          board = placePiece(
            board,
            active.cells,
            active.originRow,
            active.originCol,
            active.tint,
          );
          setState((s) => ({ ...s, board, active: null }));

          // 3) Line clear
          const lines = findClearableLines(board, 'down');
          if (lines.rows.length) {
            setState((s) => ({
              ...s,
              phase: 'clearing',
              clearingRows: lines.rows,
            }));
            await wait(CLEAR_MS, signal);
            board = clearCompletedLines(board, lines);
            setState((s) => ({
              ...s,
              board,
              clearingRows: [],
              phase: 'hold',
            }));
            await wait(320, signal);
          }

          // 4) Gravity flip + Fluid pack upward
          setState((s) => ({ ...s, phase: 'flipping', gravity: 'up' }));
          await wait(FLIP_MS, signal);

          const packed = applyGravity(board, 'up');
          const flying = buildFlying(board, packed, pad, stride, cell, PACK_MS);
          setState((s) => ({
            ...s,
            phase: 'packing',
            flying,
            board,
          }));
          await wait(PACK_MS + 40, signal);
          board = packed;
          setState((s) => ({
            ...s,
            board,
            flying: null,
            phase: 'hold',
            gravity: 'up',
          }));
          await wait(280, signal);

          // 5) Straight (I) rises from bottom
          active = spawnActive(board, 'I', 0, 'up');
          if (!active) break;
          setState((s) => ({ ...s, active, phase: 'falling' }));

          while (true) {
            await wait(FALL_MS, signal);
            const next = tryFallStep(board, active);
            if (!next) break;
            active = { ...active, ...next };
            setState((s) => ({ ...s, active }));
          }

          setState((s) => ({ ...s, phase: 'locking' }));
          await wait(120, signal);
          board = placePiece(
            board,
            active.cells,
            active.originRow,
            active.originCol,
            active.tint,
          );
          setState((s) => ({ ...s, board, active: null }));

          const linesUp = findClearableLines(board, 'up');
          if (linesUp.rows.length) {
            setState((s) => ({
              ...s,
              phase: 'clearing',
              clearingRows: linesUp.rows,
            }));
            await wait(CLEAR_MS, signal);
            board = clearCompletedLines(board, linesUp);
            board = applyGravity(board, 'up');
            setState((s) => ({
              ...s,
              board,
              clearingRows: [],
              phase: 'done',
            }));
          } else {
            setState((s) => ({ ...s, phase: 'done' }));
          }

          await wait(HOLD_END_MS, signal);
          await wait(LOOP_GAP_MS, signal);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        throw err;
      }
    };

    void run();
    return () => ac.abort();
  }, [cell, pad, stride]);

  useEffect(() => {
    if (!state.flying || !flyLayerRef.current) return;
    const nodes = flyLayerRef.current.querySelectorAll<HTMLElement>('.gg-flying');
    nodes.forEach((node) => {
      void node.offsetWidth;
      node.style.transform = `translate(${node.dataset.tx}px, ${node.dataset.ty}px) translate(-50%, -50%)`;
    });
  }, [state.flying]);

  const fallingKeys = useMemo(() => {
    if (!state.active) return null;
    return new Set(activeCells(state.active).map((p) => `${p.row},${p.col}`));
  }, [state.active]);

  const clearSet = useMemo(() => new Set(state.clearingRows), [state.clearingRows]);
  const flipping = state.phase === 'flipping';
  const packing = state.phase === 'packing';
  const arrow = state.gravity === 'up' ? '↑' : '↓';

  const displayBoard = packing && state.flying ? state.board : state.board;

  return (
    <div
      className={[
        'gg-landing-demo',
        `grav-${state.gravity}`,
        flipping ? 'flipping' : '',
        packing ? 'packing' : '',
        state.reduced ? 'reduced' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden
    >
      <div className="gg-landing-demo-frame">
        <div
          className={`gg-board gg-landing-mini-board${
            state.phase === 'falling' ? ' placing falling' : ''
          }${flipping ? ' flip-pulse' : ''}`}
          style={{
            width: widthPx,
            height: heightPx,
            ['--flip-ms' as string]: `${FLIP_MS}ms`,
          }}
        >
          {flipping ? <div className="gg-flip-sweep" /> : null}

          {Array.from({ length: 14 }, (_, row) =>
            Array.from({ length: 8 }, (_, col) => {
              const block = displayBoard[row]?.[col] ?? null;
              const key = `${row},${col}`;
              const fallingHere = fallingKeys?.has(key) ?? false;
              const isClearing = block && clearSet.has(row);
              const hideForFly = packing && state.flying && block;

              return (
                <div
                  key={key}
                  className={[
                    'gg-cell',
                    fallingHere ? 'falling-cell' : '',
                    isClearing ? 'clearing' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{
                    width: cell,
                    height: cell,
                    left: pad + col * stride,
                    top: pad + row * stride,
                  }}
                >
                  {block && !hideForFly && !isClearing && (
                    <GameCell tint={block.tint} />
                  )}
                  {block && isClearing && (
                    <GameCell tint={block.tint} className="pop-out" />
                  )}
                  {fallingHere && !block && state.active && (
                    <GameCell tint={state.active.tint} className="falling-active" />
                  )}
                </div>
              );
            }),
          )}

          {state.flying ? (
            <div className="gg-fly-layer" ref={flyLayerRef}>
              {state.flying.map((f) => (
                <div
                  key={f.id}
                  className={`gg-flying gg-block tint-${f.tint}`}
                  data-tx={f.to.x}
                  data-ty={f.to.y}
                  style={{
                    width: cell,
                    height: cell,
                    left: 0,
                    top: 0,
                    transform: `translate(${f.from.x}px, ${f.from.y}px) translate(-50%, -50%)`,
                    transition: `transform ${f.durationMs}ms cubic-bezier(0.22, 0.61, 0.36, 1)`,
                  }}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className={`gg-landing-grav-cue ${state.gravity}`} title="Gravity">
        <span>{arrow}</span>
      </div>
    </div>
  );
}
