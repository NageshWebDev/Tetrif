import { PIECE_DEFS } from './pieces';
import type { PieceDef, ShapeCells, TrayPiece } from './types';

let instanceSeq = 0;

const TINTS = 7;

function pickWeighted(defs: readonly PieceDef[], rng: () => number): PieceDef {
  const total = defs.reduce((sum, d) => sum + d.weight, 0);
  let roll = rng() * total;
  for (const def of defs) {
    roll -= def.weight;
    if (roll <= 0) return def;
  }
  return defs[defs.length - 1];
}

function createTrayPiece(def: PieceDef, rng: () => number): TrayPiece {
  instanceSeq += 1;
  return {
    instanceId: `p${instanceSeq}`,
    defId: def.id,
    cells: def.cells,
    tint: Math.floor(rng() * TINTS),
  };
}

/**
 * Soft anti-punish: if all three pieces are identical, reroll one.
 */
function softenSet(pieces: TrayPiece[], rng: () => number): TrayPiece[] {
  if (pieces.length < 3) return pieces;
  const allSame = pieces.every((p) => p.defId === pieces[0].defId);
  if (!allSame) return pieces;

  let def = pickWeighted(PIECE_DEFS, rng);
  let tries = 0;
  while (def.id === pieces[0].defId && tries < 8) {
    def = pickWeighted(PIECE_DEFS, rng);
    tries += 1;
  }
  pieces[pieces.length - 1] = createTrayPiece(def, rng);
  return pieces;
}

export function generatePieceSet(
  count = 3,
  rng: () => number = Math.random,
): TrayPiece[] {
  const pieces: TrayPiece[] = [];
  const recent = new Set<string>();

  for (let i = 0; i < count; i++) {
    let def = pickWeighted(PIECE_DEFS, rng);
    let tries = 0;
    while (recent.has(def.id) && def.cells.length >= 3 && tries < 4) {
      def = pickWeighted(PIECE_DEFS, rng);
      tries += 1;
    }
    recent.add(def.id);
    pieces.push(createTrayPiece(def, rng));
  }

  return softenSet(pieces, rng);
}

export function pieceFromDefId(defId: string, tint = 0): TrayPiece {
  const def = PIECE_DEFS.find((d) => d.id === defId);
  if (!def) throw new Error(`Unknown piece ${defId}`);
  instanceSeq += 1;
  return {
    instanceId: `p${instanceSeq}`,
    defId: def.id,
    cells: def.cells as ShapeCells,
    tint,
  };
}

export function resetPieceIds(): void {
  instanceSeq = 0;
}

/** Average cell count of a set — used in tests. */
export function averagePieceSize(pieces: TrayPiece[]): number {
  if (pieces.length === 0) return 0;
  return pieces.reduce((s, p) => s + p.cells.length, 0) / pieces.length;
}
