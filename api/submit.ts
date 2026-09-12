import { get, put } from '@vercel/blob';
import type { VercelRequest, VercelResponse } from '@vercel/node';

type BoardMode = 'solid' | 'fluid';

type Entry = {
  id: string;
  name: string;
  score: number;
  at: number;
  gridSize?: number;
  blitz?: boolean;
  mode: BoardMode;
};

const MAX = 100;
const NAME_MAX = 20;
const MAX_SCORE = 50_000_000;
const VALID_GRID_SIZES = [6, 8, 10] as const;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 12;
const rateHits = new Map<string, number>();

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function setCors(res: VercelResponse): void {
  for (const [k, v] of Object.entries(cors)) res.setHeader(k, v);
}

function json(res: VercelResponse, data: unknown, status = 200): void {
  setCors(res);
  res.status(status).json(data);
}

function sanitizeName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const n = raw.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
  return n.length >= 1 ? n : null;
}

function parseMode(raw: unknown): BoardMode {
  return raw === 'fluid' ? 'fluid' : 'solid';
}

function checkRateLimit(ip: string): boolean {
  const bucket = `${ip}:${Math.floor(Date.now() / RATE_WINDOW_MS)}`;
  const cur = rateHits.get(bucket) ?? 0;
  if (cur >= RATE_MAX) return false;
  rateHits.set(bucket, cur + 1);
  return true;
}

async function readBoard(year: number, mode: BoardMode): Promise<Entry[]> {
  try {
    const result = await get(`tetrif-leaderboard/${year}-${mode}.json`, {
      access: 'private',
      useCache: false,
    });
    if (!result?.stream) return [];
    const text = await new Response(result.stream).text();
    const parsed = JSON.parse(text) as Entry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeBoard(year: number, mode: BoardMode, entries: Entry[]): Promise<void> {
  await put(
    `tetrif-leaderboard/${year}-${mode}.json`,
    JSON.stringify(entries.slice(0, MAX)),
    {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    },
  );
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    setCors(res);
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return json(res, { error: 'Method not allowed' }, 405);
  }

  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : forwarded?.[0]) ??
    (typeof req.headers['x-real-ip'] === 'string' ? req.headers['x-real-ip'] : null) ??
    'unknown';
  if (!checkRateLimit(ip)) {
    return json(res, { error: 'Too many submits. Try again shortly.' }, 429);
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const name = sanitizeName(body.name);
  const playerId = typeof body.playerId === 'string' ? body.playerId.slice(0, 64) : '';
  const score = Math.floor(Number(body.score));
  const year = Number(body.year) || new Date().getFullYear();
  const gridSize = Number(body.gridSize);
  const blitz = Boolean(body.blitz);
  const mode = parseMode(body.mode);

  if (!name) return json(res, { error: `Name must be 1–${NAME_MAX} characters.` }, 400);
  if (!playerId || playerId.length < 8) return json(res, { error: 'Invalid player id.' }, 400);
  if (!Number.isFinite(score) || score < 1) return json(res, { error: 'Score too low.' }, 400);
  if (score > MAX_SCORE) return json(res, { error: 'Score rejected.' }, 400);
  if (!(VALID_GRID_SIZES as readonly number[]).includes(gridSize)) {
    return json(res, { error: 'Invalid grid size.' }, 400);
  }

  const board = await readBoard(year, mode);
  const floor = board.length >= MAX ? board[MAX - 1]!.score : 0;
  if (board.length >= MAX && score <= floor) {
    return json(res, { accepted: false, rank: null, year, mode });
  }

  const entry: Entry = {
    id: playerId,
    name,
    score,
    at: Date.now(),
    gridSize,
    blitz,
    mode,
  };

  const without = board.filter((e) => e.id !== playerId);
  const next = [...without, entry].sort((a, b) => b.score - a.score || a.at - b.at).slice(0, MAX);
  const rankIdx = next.findIndex((e) => e.id === playerId);
  if (rankIdx < 0) {
    return json(res, { accepted: false, rank: null, year, mode });
  }

  await writeBoard(year, mode, next);
  return json(res, { accepted: true, rank: rankIdx + 1, year, mode });
}
