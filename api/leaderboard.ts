import { get } from '@vercel/blob';
import type { VercelRequest, VercelResponse } from '@vercel/node';

type BoardMode = 'solid' | 'fluid';

type Entry = {
  id: string;
  name: string;
  score: number;
  at: number;
  gridSize?: number;
  blitz?: boolean;
  mode?: BoardMode;
};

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

function parseMode(raw: unknown): BoardMode {
  return raw === 'fluid' ? 'fluid' : 'solid';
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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    setCors(res);
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    return json(res, { error: 'Method not allowed' }, 405);
  }

  const yearParam = Array.isArray(req.query.year) ? req.query.year[0] : req.query.year;
  const modeParam = Array.isArray(req.query.mode) ? req.query.mode[0] : req.query.mode;
  const year = Number(yearParam) || new Date().getFullYear();
  const mode = parseMode(modeParam);
  const entries = await readBoard(year, mode);
  return json(res, { year, mode, entries });
}
