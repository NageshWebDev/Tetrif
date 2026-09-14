import { isValidName, sanitizeName } from './profile';

export type ShareMode = 'solid' | 'fluid';

export type ShareOutcome = 'shared' | 'copied' | 'failed';

export type ChallengeInvite = {
  score: number;
  mode: ShareMode;
  player: string | null;
};

/** Client-side HMAC secret — raises the bar for casual URL edits (not true secrecy). */
const CHALLENGE_SECRET = 'tetrif-challenge-v1-n3on-gr4v1ty-k3y';
const CHALLENGE_VERSION = '1';
const MAX_CHALLENGE_SCORE = 50_000_000;

/** Sam → Sam's, Jess → Jess' */
export function possessiveName(name: string): string {
  const n = sanitizeName(name);
  if (!n) return 'their';
  return /s$/i.test(n) ? `${n}'` : `${n}'s`;
}

function bytesToB64url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function b64urlToBytes(token: string): Uint8Array | null {
  try {
    const padded = token.replace(/-/g, '+').replace(/_/g, '/');
    const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
    const bin = atob(padded + pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

function utf8ToB64url(text: string): string {
  return bytesToB64url(new TextEncoder().encode(text));
}

function b64urlToUtf8(token: string): string | null {
  const bytes = b64urlToBytes(token);
  if (!bytes) return null;
  try {
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

async function hmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(CHALLENGE_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

function buildCanonical(score: number, mode: ShareMode, player: string | null): string {
  return `${CHALLENGE_VERSION}|${score}|${mode}|${player ?? ''}`;
}

function parseCanonical(canonical: string): ChallengeInvite | null {
  const parts = canonical.split('|');
  if (parts.length !== 4) return null;
  const [ver, scoreRaw, modeRaw, playerRaw] = parts;
  if (ver !== CHALLENGE_VERSION) return null;
  const score = Math.floor(Number(scoreRaw));
  if (!Number.isFinite(score) || score < 0 || score > MAX_CHALLENGE_SCORE) return null;
  if (modeRaw !== 'solid' && modeRaw !== 'fluid') return null;
  const playerClean = playerRaw ? sanitizeName(playerRaw) : '';
  const player = playerClean && isValidName(playerClean) ? playerClean : null;
  // Reject if a player was claimed but sanitization emptied it (tamper / garbage)
  if (playerRaw && !player) return null;
  return { score, mode: modeRaw, player };
}

/** Create a signed challenge token for the share URL. */
export async function signChallengeToken(
  score: number,
  mode: ShareMode,
  player?: string,
): Promise<string> {
  const cleanScore = Math.max(0, Math.floor(score));
  const clean = player ? sanitizeName(player) : '';
  const playerName = clean && isValidName(clean) ? clean : null;
  const canonical = buildCanonical(cleanScore, mode, playerName);
  const key = await hmacKey();
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(canonical));
  const sig = bytesToB64url(new Uint8Array(sigBuf));
  return `${utf8ToB64url(canonical)}.${sig}`;
}

/** Verify a signed challenge token. Returns null if missing, malformed, or forged. */
export async function verifyChallengeToken(token: string): Promise<ChallengeInvite | null> {
  const trimmed = token.trim();
  const dot = trimmed.indexOf('.');
  if (dot <= 0 || dot === trimmed.length - 1) return null;
  const payloadB64 = trimmed.slice(0, dot);
  const sigB64 = trimmed.slice(dot + 1);
  const canonical = b64urlToUtf8(payloadB64);
  const sig = b64urlToBytes(sigB64);
  if (!canonical || !sig) return null;

  const invite = parseCanonical(canonical);
  if (!invite) return null;

  try {
    const key = await hmacKey();
    const sigBytes = Uint8Array.from(sig);
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(canonical),
    );
    return ok ? invite : null;
  } catch {
    return null;
  }
}

export async function challengeShareUrl(
  score: number,
  mode: ShareMode,
  player?: string,
): Promise<string> {
  const url = new URL(window.location.origin + window.location.pathname);
  const token = await signChallengeToken(score, mode, player);
  url.searchParams.set('c', token);
  return url.toString();
}

export function challengeShareText(
  score: number,
  mode: ShareMode,
  link: string,
  player?: string,
): string {
  const modeLabel = mode === 'fluid' ? 'Fluid' : 'Solid';
  const clean = player ? sanitizeName(player) : '';
  if (clean && isValidName(clean)) {
    return `${clean} scored ${score.toLocaleString()} on Tetrif (${modeLabel}). Think you can beat that?\n${link}`;
  }
  return `I scored ${score.toLocaleString()} on Tetrif (${modeLabel}). Think you can beat me?\n${link}`;
}

export function formatChallengeBanner(invite: ChallengeInvite): string {
  const modeLabel = invite.mode === 'fluid' ? 'Fluid' : 'Solid';
  const score = invite.score.toLocaleString();
  if (invite.player) {
    return `Beat ${possessiveName(invite.player)} ${score} score in ${modeLabel} mode.`;
  }
  return `Beat ${score} in ${modeLabel} mode.`;
}

export async function shareChallenge(
  score: number,
  mode: ShareMode,
  player?: string,
): Promise<ShareOutcome> {
  const link = await challengeShareUrl(score, mode, player);
  const text = challengeShareText(score, mode, link, player);
  const title = 'Tetrif challenge';

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title, text, url: link });
      return 'shared';
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return 'failed';
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return 'copied';
    }
  } catch {
    /* fall through */
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok ? 'copied' : 'failed';
  } catch {
    return 'failed';
  }
}

/** Read signed ?c= from the current URL. Unsigned legacy params are ignored. */
export async function readChallengeInvite(): Promise<ChallengeInvite | null> {
  try {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('c');
    if (!token) return null;
    return verifyChallengeToken(token);
  } catch {
    return null;
  }
}
