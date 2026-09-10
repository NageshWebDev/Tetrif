# Tetrif leaderboard (Cloudflare Worker)

Yearly top 100 scores. Soft checks only (name length, score range, rate limit). Client can still cheat — treat ranks as casual.

## Deploy

```bash
cd worker
npm install
npx wrangler login
npx wrangler kv namespace create TETRIF_LB
```

Paste the KV namespace id into `wrangler.toml`, then:

```bash
npx wrangler deploy
```

Copy the Worker URL into the Vite app:

```
VITE_LEADERBOARD_URL=https://tetrif-leaderboard.<your-subdomain>.workers.dev
```

## API

- `GET /leaderboard?year=2026` → `{ year, entries: [{ id, name, score, at, gridSize?, blitz? }] }`
- `POST /submit` → body `{ playerId, name, score, gridSize, blitz, year? }` → `{ accepted, rank }`

Without `VITE_LEADERBOARD_URL`, the game uses a **this-device** top 100 so UI still works offline.
