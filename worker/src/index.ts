/**
 * Tetrif leaderboard Worker — yearly top 100 in Cloudflare KV (Solid / Fluid).
 *
 * Setup:
 *   cd worker && npm i && npx wrangler login
 *   npx wrangler kv namespace create TETRIF_LB
 *   Put the id into wrangler.toml, then: npx wrangler deploy
 *
 * Bind the Worker URL as VITE_LEADERBOARD_URL in the Vite app.
 */

export interface Env {
  TETRIF_LB: KVNamespace;
}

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
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 8;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...cors },
  });
}

function sanitizeName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const n = raw.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
  return n.length >= 1 ? n : null;
}

function parseMode(raw: unknown): BoardMode {
  return raw === 'fluid' ? 'fluid' : 'solid';
}

async function readBoard(env: Env, year: number, mode: BoardMode): Promise<Entry[]> {
  const raw = await env.TETRIF_LB.get(`board:${year}:${mode}`);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Entry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeBoard(
  env: Env,
  year: number,
  mode: BoardMode,
  entries: Entry[],
): Promise<void> {
  await env.TETRIF_LB.put(`board:${year}:${mode}`, JSON.stringify(entries.slice(0, MAX)));
}

async function rateLimit(env: Env, ip: string): Promise<boolean> {
  const key = `rate:${ip}:${Math.floor(Date.now() / RATE_WINDOW_MS)}`;
  const cur = Number((await env.TETRIF_LB.get(key)) ?? '0');
  if (cur >= RATE_MAX) return false;
  await env.TETRIF_LB.put(key, String(cur + 1), { expirationTtl: 120 });
  return true;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, '') || '/';

    if (request.method === 'GET' && (path === '/leaderboard' || path === '/')) {
      const year = Number(url.searchParams.get('year')) || new Date().getFullYear();
      const mode = parseMode(url.searchParams.get('mode'));
      const entries = await readBoard(env, year, mode);
      return json({ year, mode, entries });
    }

    if (request.method === 'POST' && path === '/submit') {
      const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
      if (!(await rateLimit(env, ip))) {
        return json({ error: 'Too many submits. Try again shortly.' }, 429);
      }

      let body: Record<string, unknown>;
      try {
        body = (await request.json()) as Record<string, unknown>;
      } catch {
        return json({ error: 'Invalid JSON' }, 400);
      }

      const name = sanitizeName(body.name);
      const playerId = typeof body.playerId === 'string' ? body.playerId.slice(0, 64) : '';
      const score = Math.floor(Number(body.score));
      const year = Number(body.year) || new Date().getFullYear();
      const gridSize = Number(body.gridSize);
      const blitz = Boolean(body.blitz);
      const mode = parseMode(body.mode);

      if (!name) return json({ error: `Name must be 1–${NAME_MAX} characters.` }, 400);
      if (!playerId || playerId.length < 8) return json({ error: 'Invalid player id.' }, 400);
      if (!Number.isFinite(score) || score < 1) return json({ error: 'Score too low.' }, 400);
      if (score > MAX_SCORE) return json({ error: 'Score rejected.' }, 400);
      if (![6, 8, 10].includes(gridSize)) {
        return json({ error: 'Invalid grid size.' }, 400);
      }

      const board = await readBoard(env, year, mode);
      const floor = board.length >= MAX ? board[MAX - 1]!.score : 0;
      if (board.length >= MAX && score <= floor) {
        return json({ accepted: false, rank: null, year, mode });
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
        return json({ accepted: false, rank: null, year, mode });
      }

      await writeBoard(env, year, mode, next);
      return json({ accepted: true, rank: rankIdx + 1, year, mode });
    }

    return json({ error: 'Not found' }, 404);
  },
};
