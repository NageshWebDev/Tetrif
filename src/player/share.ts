import { isValidName, sanitizeName } from './profile';

export type ShareMode = 'solid' | 'fluid';

export type ShareOutcome = 'shared' | 'copied' | 'failed';

export type ChallengeInvite = {
  score: number;
  mode: ShareMode;
  player: string | null;
};

/** Sam → Sam's, Jess → Jess' */
export function possessiveName(name: string): string {
  const n = sanitizeName(name);
  if (!n) return 'their';
  return /s$/i.test(n) ? `${n}'` : `${n}'s`;
}

export function challengeShareUrl(score: number, mode: ShareMode, player?: string): string {
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('challenge', String(Math.max(0, Math.floor(score))));
  url.searchParams.set('mode', mode);
  const clean = player ? sanitizeName(player) : '';
  if (clean && isValidName(clean)) {
    url.searchParams.set('player', clean);
  }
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
  const link = challengeShareUrl(score, mode, player);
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

/** Read ?challenge=&mode=&player= from the current URL (landing invite). */
export function readChallengeInvite(): ChallengeInvite | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('challenge');
    if (!raw) return null;
    const score = Math.floor(Number(raw));
    if (!Number.isFinite(score) || score < 1) return null;
    const mode: ShareMode = params.get('mode') === 'fluid' ? 'fluid' : 'solid';
    const playerRaw = params.get('player');
    const playerClean = playerRaw ? sanitizeName(playerRaw) : '';
    const player = playerClean && isValidName(playerClean) ? playerClean : null;
    return { score, mode, player };
  } catch {
    return null;
  }
}
