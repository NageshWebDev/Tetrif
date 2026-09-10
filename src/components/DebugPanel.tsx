import { PIECE_DEFS } from '../game';
import { useGameStore } from '../store/gameStore';
import './DebugPanel.css';

export function DebugPanel() {
  const open = useGameStore((s) => s.debugOpen);
  const toggleDebug = useGameStore((s) => s.toggleDebug);
  const stats = useGameStore((s) => s.debugStats);
  const showMatrix = useGameStore((s) => s.showMatrix);
  const animationsEnabled = useGameStore((s) => s.animationsEnabled);
  const board = useGameStore((s) => s.board);
  const currentGravity = useGameStore((s) => s.currentGravity);
  const piecesUntilGravityFlip = useGameStore((s) => s.piecesUntilGravityFlip);
  const s = useGameStore;

  if (!import.meta.env.DEV) return null;

  const avgOcc =
    stats.occupancySamples.length === 0
      ? 0
      : stats.occupancySamples.reduce((a, b) => a + b, 0) / stats.occupancySamples.length;

  return (
    <div className={`gg-debug ${open ? 'open' : ''}`}>
      <button type="button" className="gg-debug-toggle" onClick={toggleDebug}>
        {open ? 'DEBUG ×' : 'DEBUG'}
      </button>
      {open && (
        <div className="gg-debug-body">
          <div className="gg-debug-actions">
            <button type="button" onClick={() => s.getState().debugResetBoard()}>
              Reset board
            </button>
            <button type="button" onClick={() => s.getState().debugEmptyBoard()}>
              Empty
            </button>
            <button type="button" onClick={() => s.getState().debugRandomFill()}>
              Random fill
            </button>
            <button type="button" onClick={() => s.getState().debugTriggerClear()}>
              Clear check
            </button>
            <button type="button" onClick={() => s.getState().debugToggleAnimations()}>
              Anims {animationsEnabled ? 'ON' : 'OFF'}
            </button>
            <button type="button" onClick={() => s.getState().debugSimulateGameOver()}>
              Sim game over
            </button>
            <button type="button" onClick={() => s.getState().debugToggleMatrix()}>
              Matrix {showMatrix ? 'ON' : 'OFF'}
            </button>
            <button type="button" onClick={() => s.getState().debugAdjustScore(500)}>
              Score +500
            </button>
            <button type="button" onClick={() => s.getState().debugAdjustScore(-500)}>
              Score −500
            </button>
            <button type="button" onClick={() => s.getState().debugChargeAllPowers()}>
              Charge all powers
            </button>
          </div>

          <div className="gg-debug-row">
            <span>SFX test</span>
            <button type="button" onClick={() => import('../audio/audio').then((a) => { a.unlockAudio(); a.playPieceLock(); })}>
              lock
            </button>
            <button type="button" onClick={() => import('../audio/audio').then((a) => { a.unlockAudio(); a.playLineClear(1, 0); })}>
              1
            </button>
            <button type="button" onClick={() => import('../audio/audio').then((a) => { a.unlockAudio(); a.playLineClear(2, 0); })}>
              2
            </button>
            <button type="button" onClick={() => import('../audio/audio').then((a) => { a.unlockAudio(); a.playLineClear(3, 0); })}>
              3
            </button>
            <button type="button" onClick={() => import('../audio/audio').then((a) => { a.unlockAudio(); a.playLineClear(4, 0); })}>
              TETRIF
            </button>
            <button type="button" onClick={() => import('../audio/audio').then((a) => { a.unlockAudio(); a.playLineClear(2, 1); })}>
              ×2
            </button>
            <button type="button" onClick={() => import('../audio/audio').then((a) => { a.unlockAudio(); a.playLineClear(2, 2); })}>
              ×3
            </button>
            <button type="button" onClick={() => import('../audio/audio').then((a) => { a.unlockAudio(); a.playPowerReady(); })}>
              ready
            </button>
            <button type="button" onClick={() => import('../audio/audio').then((a) => { a.unlockAudio(); a.playGravityFlip('up'); })}>
              grav↑
            </button>
            <button type="button" onClick={() => import('../audio/audio').then((a) => { a.unlockAudio(); a.playGravityFlip('down'); })}>
              grav↓
            </button>
            <button type="button" onClick={() => import('../audio/audio').then((a) => { a.unlockAudio(); a.playBomb(); })}>
              bomb
            </button>
          </div>

          <div className="gg-debug-row">
            <span>Force gravity</span>
            {(['up', 'down'] as const).map((d) => (
              <button key={d} type="button" onClick={() => s.getState().debugForceGravity(d)}>
                {d}
              </button>
            ))}
          </div>

          <div className="gg-debug-row">
            <span>Set pieces</span>
            <button
              type="button"
              onClick={() =>
                s.getState().debugSetPieces(['O', 'T', 'I'])
              }
            >
              mix
            </button>
            <button
              type="button"
              onClick={() => s.getState().debugSetPieces(['S', 'Z', 'L'])}
            >
              hard
            </button>
            <select
              onChange={(e) => {
                const id = e.target.value;
                if (!id) return;
                const tray = useGameStore.getState().tray;
                const ids = tray.map((p) => p.defId);
                if (ids.length < 3) ids.push(id);
                else ids[0] = id;
                s.getState().debugSetPieces(ids.slice(0, 3));
              }}
              defaultValue=""
            >
              <option value="">replace first…</option>
              {PIECE_DEFS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <pre className="gg-debug-stats">
            {`Gravity: ${currentGravity.toUpperCase()}
Pieces until flip: ${piecesUntilGravityFlip}
turns: ${stats.turns}
last gravity: ${stats.gravityHistory.slice(-1)[0] ?? '—'}
consecutive same: ${stats.consecutiveSameGravity}
lines cleared: ${stats.totalLinesCleared}
cascades: ${stats.totalCascades}
avg occupancy: ${(avgOcc * 100).toFixed(1)}%
shift+click cell to toggle`}
          </pre>

          {showMatrix && (
            <pre className="gg-debug-matrix">
              {board.map((row) => row.map((c) => (c ? '■' : '·')).join(' ')).join('\n')}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
