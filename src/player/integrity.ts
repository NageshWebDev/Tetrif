/** Casual local integrity — not cryptographic security against experts. */
const APP_SALT = 'tetrif-v1-local-integrity';

export async function signScore(playerId: string, score: number): Promise<string> {
  const payload = `${playerId}|${Math.floor(score)}|${APP_SALT}`;
  const data = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyScore(
  playerId: string,
  score: number,
  sig: string | undefined,
): Promise<boolean> {
  if (!sig) return false;
  const expected = await signScore(playerId, score);
  return expected === sig;
}
