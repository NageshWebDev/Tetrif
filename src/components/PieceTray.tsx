import { useGameStore } from '../store/gameStore';
import { PieceView } from './Piece';
import './PieceTray.css';

/** Preview only the upcoming tray piece (not the one currently falling). */
export function PieceTray() {
  const next = useGameStore((s) => s.tray[0] ?? null);

  return (
    <div className="gg-tray">
      <div className="gg-section-label">NEXT</div>
      <div className="gg-tray-row">
        {next ? (
          <PieceView piece={next} selected={false} dimmed={false} />
        ) : (
          <div className="gg-piece-slot" aria-hidden />
        )}
      </div>
    </div>
  );
}
