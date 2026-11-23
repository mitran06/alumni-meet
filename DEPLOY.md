# Alumni Meet 2026: deploy & run

Runs on the `alumni` VM (`ssh alumni`) at `~/alumni-meet` as its own compose project (`alumni-meet`),
separate from token-verification.

## Services
- **app**: Next.js + SQLite (`/data/alumni.db` on the `alumni-meet_data` volume). Published on **:3100**.
- **backup**: hourly online SQLite backup into `~/alumni-meet/backups` (keeps 48).
- **quicktunnel** (profile, off by default): temporary `https://*.trycloudflare.com` link for testing the camera.

## Secrets: `~/alumni-meet/.env` (chmod 600)
`ADMIN_PASSWORD` (desk password), `SESSION_SECRET`, `QR_SECRET`.
**Never change `QR_SECRET` once passes are in use:** every existing QR would stop scanning.
Changing `ADMIN_PASSWORD` is safe (`docker compose up -d` after editing).

## Deploy an update
```bash
# from the laptop, in this repo
rsync -az --delete --exclude node_modules --exclude .next --exclude data --exclude backups \
  --exclude .playwright-mcp --exclude .env --exclude tsconfig.tsbuildinfo ./ alumni:alumni-meet/
ssh alumni 'cd ~/alumni-meet && docker compose up -d --build'
```

## Putting it on alumni.blr.amrita.edu (for Rochit)
Reverse-proxy `https://alumni.blr.amrita.edu` → `http://172.30.25.211:3100`.
- It **must be HTTPS**: the desk camera scanner and the secure session cookies need it.
- Pass the `Host` header through and set `X-Forwarded-For` / `X-Forwarded-Proto`.
- Plain HTTP only, no websockets. Upload size: allow at least 5 MB (CSV upload).
Once it's live, stop the test tunnel: `docker compose stop quicktunnel`.

## Test link
```bash
ssh alumni 'cd ~/alumni-meet && docker compose --profile quicktunnel up -d && docker compose logs quicktunnel | grep -o "https://.*trycloudflare.com"'
ssh alumni 'cd ~/alumni-meet && docker compose stop quicktunnel'   # take it down
```
The link changes every time the tunnel restarts.

## Restore a backup
```bash
ssh alumni 'cd ~/alumni-meet && docker compose stop app && \
  docker run --rm -v alumni-meet_data:/data -v $PWD/backups:/b alpine cp /b/<file>.db /data/alumni.db && \
  docker run --rm -v alumni-meet_data:/data alpine rm -f /data/alumni.db-wal /data/alumni.db-shm && \
  docker compose start app'
```

## Agenda
Edit `src/content/agenda.ts`, then deploy.

## Local dev
`npm i && npx tsx scripts/seed-dev.ts && DB_PATH=data/dev.db npm run dev` → http://localhost:3100 (desk password `admin`, demo login `demo@example.com`).
Tests: `npm test`.
