import { PIECE_PREVIEW_SPAN, pieceBounds } from '../game';
import type { TrayPiece } from '../game';
import './Piece.css';

/** Fixed preview cell size — same for every piece. */
export const PREVIEW_CELL = 12;
const PREVIEW_GAP = 2;
const SLOT_PAD = 8;

export function PieceView({
  piece,
  selected,
  dimmed,
  onSelect,
  cellSize = PREVIEW_CELL,
}: {
  piece: TrayPiece;
  selected?: boolean;
  dimmed?: boolean;
  onSelect?: () => void;
  cellSize?: number;
}) {
  const { rows, cols } = pieceBounds(piece.cells);
  const gap = PREVIEW_GAP;
  const span = PIECE_PREVIEW_SPAN;
  const gridW = span * cellSize + (span - 1) * gap;
  const gridH = span * cellSize + (span - 1) * gap;
  const offsetC = Math.floor((span - cols) / 2);
  const offsetR = Math.floor((span - rows) / 2);

  const inner = (
    <div
      className="gg-piece-grid"
      style={{
        width: gridW,
        height: gridH,
      }}
    >
      {piece.cells.map(([r, c]) => (
        <div
          key={`${r}-${c}`}
          className={`gg-piece-cell tint-${piece.tint}`}
          style={{
            width: cellSize,
            height: cellSize,
            left: (c + offsetC) * (cellSize + gap),
            top: (r + offsetR) * (cellSize + gap),
          }}
        />
      ))}
    </div>
  );

  const className = [
    'gg-piece',
    selected ? 'selected' : '',
    dimmed ? 'dimmed' : '',
    !onSelect ? 'preview-only' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const slotStyle = {
    width: gridW + SLOT_PAD * 2,
    height: gridH + SLOT_PAD * 2,
  };

  if (!onSelect) {
    return (
      <div
        className={className}
        style={slotStyle}
        aria-label={`Next piece ${piece.defId}`}
      >
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={className}
      style={slotStyle}
      onClick={onSelect}
      disabled={dimmed}
      aria-label={`Piece ${piece.defId}`}
    >
      {inner}
    </button>
  );
}
