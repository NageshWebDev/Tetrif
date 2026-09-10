import { signScore, verifyScore } from './integrity';

export const NAME_MAX = 20;
const PROFILE_KEY = 'tetrif-profile-v1';

export type PlayerProfile = {
  playerId: string;
  name: string;
  best: number;
  bestSig?: string;
};

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `p-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function sanitizeName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
}

export function isValidName(name: string): boolean {
  const n = sanitizeName(name);
  return n.length >= 1 && n.length <= NAME_MAX;
}

export function loadProfile(): PlayerProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerProfile;
    if (!parsed?.playerId || typeof parsed.name !== 'string') return null;
    return {
      playerId: parsed.playerId,
      name: sanitizeName(parsed.name),
      best: Math.max(0, Math.floor(Number(parsed.best) || 0)),
      bestSig: typeof parsed.bestSig === 'string' ? parsed.bestSig : undefined,
    };
  } catch {
    return null;
  }
}

async function saveProfile(profile: PlayerProfile): Promise<void> {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    /* ignore */
  }
}

export async function ensureProfile(): Promise<PlayerProfile> {
  const existing = loadProfile();
  if (existing?.playerId) {
    const ok = await verifyScore(existing.playerId, existing.best, existing.bestSig);
    if (!ok && existing.best > 0) {
      const cleared = { ...existing, best: 0, bestSig: await signScore(existing.playerId, 0) };
      await saveProfile(cleared);
      return cleared;
    }
    if (!existing.bestSig) {
      const signed = {
        ...existing,
        bestSig: await signScore(existing.playerId, existing.best),
      };
      await saveProfile(signed);
      return signed;
    }
    return existing;
  }
  const playerId = newId();
  const profile: PlayerProfile = {
    playerId,
    name: '',
    best: 0,
    bestSig: await signScore(playerId, 0),
  };
  await saveProfile(profile);
  return profile;
}

export async function setPlayerName(name: string): Promise<PlayerProfile | null> {
  const clean = sanitizeName(name);
  if (!isValidName(clean)) return null;
  const base = await ensureProfile();
  const profile: PlayerProfile = {
    ...base,
    name: clean,
    bestSig: await signScore(base.playerId, base.best),
  };
  await saveProfile(profile);
  return profile;
}

export async function recordLocalBest(score: number): Promise<PlayerProfile> {
  const profile = await ensureProfile();
  const n = Math.max(0, Math.floor(score));
  if (n <= profile.best) return profile;
  const next: PlayerProfile = {
    ...profile,
    best: n,
    bestSig: await signScore(profile.playerId, n),
  };
  await saveProfile(next);
  return next;
}
