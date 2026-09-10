import { sanitizeName, isValidName, NAME_MAX } from './profile';

export type LeaderboardEntry = {
  id: string;
  name: string;
  score: number;
  at: number;
  gridSize?: number;
  blitz?: boolean;
};

export type LeaderboardBoard = {
  year: number;
  entries: LeaderboardEntry[];
  source: 'global' | 'device';
};

const LOCAL_BOARD_KEY = 'tetrif-device-board-v1';
const MAX_ENTRIES = 100;
const MAX_SCORE = 50_000_000;

function apiBase(): string | null {
  const url = (import.meta.env.VITE_LEADERBOARD_URL as string | undefined)?.trim();
  return url ? url.replace(/\/$/, '') : null;
}

export function hasGlobalLeaderboard(): boolean {
  return Boolean(apiBase());
}

function currentYear(): number {
  return new Date().getFullYear();
}

function loadDeviceBoard(year = currentYear()): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_BOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Record<string, LeaderboardEntry[]>;
    const list = parsed[String(year)] ?? [];
    return Array.isArray(list) ? list.slice(0, MAX_ENTRIES) : [];
  } catch {
    return [];
  }
}

function saveDeviceBoard(year: number, entries: LeaderboardEntry[]): void {
  try {
    const raw = localStorage.getItem(LOCAL_BOARD_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, LeaderboardEntry[]>) : {};
    all[String(year)] = entries.slice(0, MAX_ENTRIES);
    localStorage.setItem(LOCAL_BOARD_KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

function insertLocal(
  entries: LeaderboardEntry[],
  candidate: LeaderboardEntry,
): { entries: LeaderboardEntry[]; accepted: boolean; rank: number | null } {
  const filtered = entries.filter((e) => e.id !== candidate.id);
  const next = [...filtered, candidate].sort((a, b) => b.score - a.score || a.at - b.at);
  const trimmed = next.slice(0, MAX_ENTRIES);
  const rankIdx = trimmed.findIndex((e) => e.id === candidate.id);
  return {
    entries: trimmed,
    accepted: rankIdx >= 0,
    rank: rankIdx >= 0 ? rankIdx + 1 : null,
  };
}

export async function fetchLeaderboard(year = currentYear()): Promise<LeaderboardBoard> {
  const base = apiBase();
  if (!base) {
    return { year, entries: loadDeviceBoard(year), source: 'device' };
  }
  try {
    const res = await fetch(`${base}/leaderboard?year=${year}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { year?: number; entries?: LeaderboardEntry[] };
    return {
      year: data.year ?? year,
      entries: Array.isArray(data.entries) ? data.entries.slice(0, MAX_ENTRIES) : [],
      source: 'global',
    };
  } catch {
    return { year, entries: loadDeviceBoard(year), source: 'device' };
  }
}

export type SubmitResult =
  | { ok: true; accepted: boolean; rank: number | null; source: 'global' | 'device' }
  | { ok: false; error: string };

export async function submitScore(input: {
  playerId: string;
  name: string;
  score: number;
  gridSize: number;
  blitz: boolean;
}): Promise<SubmitResult> {
  const name = sanitizeName(input.name);
  if (!isValidName(name)) return { ok: false, error: `Name must be 1–${NAME_MAX} characters.` };

  const score = Math.floor(input.score);
  if (!Number.isFinite(score) || score < 1) return { ok: false, error: 'Score too low.' };
  if (score > MAX_SCORE) return { ok: false, error: 'Score rejected.' };

  const year = currentYear();
  const entry: LeaderboardEntry = {
    id: input.playerId,
    name,
    score,
    at: Date.now(),
    gridSize: input.gridSize,
    blitz: input.blitz,
  };

  const base = apiBase();
  if (!base) {
    const current = loadDeviceBoard(year);
    const { entries, accepted, rank } = insertLocal(current, entry);
    saveDeviceBoard(year, entries);
    return { ok: true, accepted, rank, source: 'device' };
  }

  try {
    const res = await fetch(`${base}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: input.playerId,
        name,
        score,
        gridSize: input.gridSize,
        blitz: input.blitz,
        year,
      }),
    });
    const data = (await res.json()) as {
      accepted?: boolean;
      rank?: number | null;
      error?: string;
    };
    if (!res.ok) {
      return { ok: false, error: data.error ?? `Submit failed (${res.status})` };
    }
    return {
      ok: true,
      accepted: Boolean(data.accepted),
      rank: typeof data.rank === 'number' ? data.rank : null,
      source: 'global',
    };
  } catch {
    const current = loadDeviceBoard(year);
    const { entries, accepted, rank } = insertLocal(current, entry);
    saveDeviceBoard(year, entries);
    return { ok: true, accepted, rank, source: 'device' };
  }
}
