/**
 * Lightweight feedback helpers — callouts + intensity from confirmed clear events.
 * Gameplay scoring stays authoritative; this only labels audiovisual feedback.
 */

/** Rows cleared in one resolution step → visual/audio intensity 1–4. */
export function clearIntensityFromRows(rows: number): 1 | 2 | 3 | 4 {
  const n = Math.max(0, Math.floor(rows));
  if (n <= 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 4;
}

/**
 * Callout for a confirmed clear.
 * @param rows lines cleared in this step
 * @param cascadeIndex 0 = first clear in the cascade sequence
 */
export function clearCallout(rows: number, cascadeIndex: number): string | null {
  if (rows <= 0) return null;
  if (cascadeIndex > 0) return `CHAIN ×${cascadeIndex + 1}`;
  if (rows === 1) return null;
  if (rows === 2) return 'DOUBLE';
  if (rows === 3) return 'TRIPLE';
  return 'TETRIF!';
}

/** Format score popup from the engine's awarded delta. */
export function formatScoreDelta(scoreDelta: number): string {
  const n = Math.max(0, Math.floor(scoreDelta));
  return `+${n.toLocaleString('en-US')}`;
}

/** True when any power meter newly crossed into READY. */
export function anyPowerBecameReady(
  prev: { bombReady: boolean; flipReady: boolean; slowReady: boolean },
  next: { bombReady: boolean; flipReady: boolean; slowReady: boolean },
): boolean {
  return (
    (!prev.bombReady && next.bombReady) ||
    (!prev.flipReady && next.flipReady) ||
    (!prev.slowReady && next.slowReady)
  );
}
