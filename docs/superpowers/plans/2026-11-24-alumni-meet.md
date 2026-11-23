# Alumni Meet 2026 Check-in Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Passwordless alumni pass app + admin desk check-in for Alumni Meet 2026, deployed on the `alumni` VM.

**Architecture:** Single Next.js (App Router, TS) app with route handlers + server components, SQLite via better-sqlite3 (WAL) on a volume, signed-cookie sessions. Pure logic (QR, CSV, merge) lives in `src/lib` with vitest coverage; UI is hand-crafted CSS + inline SVG art in the poster's language.

**Tech Stack:** Next.js 15, React 19, TypeScript, better-sqlite3, qrcode (SVG), a camera QR decoder (`qr-scanner` or BarcodeDetector + jsQR fallback), papaparse, vitest, Docker compose.

**Spec:** `docs/superpowers/specs/2026-11-24-alumni-meet-design.md`

## Global Constraints
- QR payload: `AM26.<base64url(lowercased email)>.<10-char base64url HMAC-SHA256(QR_SECRET, email)>`.
- Registered = attending in (yes, maybe, spot). Declined counted separately.
- Alumni-side responses never include phone, others' email, companions, message.
- Credit copy exactly: "Made for Amrita Alumni by Mitran and Rochit"; Mitran → https://mitran.dev, Rochit → https://www.linkedin.com/in/rochit-madamanchi-6063731b1/.
- Amrita logo unaltered; maroon `#A4123F`. TZ Asia/Kolkata for displayed times.
- Env: `ADMIN_PASSWORD`, `SESSION_SECRET`, `QR_SECRET`, `DB_PATH` (default `./data/alumni.db`).
- Container listens 3000, published `0.0.0.0:3100`.

## Review Focus
1. Email typed with spaces/caps at login or in CSV → still matches (normalize everywhere via `normEmail`).
2. CSV with BOM, CRLF, reordered/renamed-with-spaces headers → parses; missing name/email column → clear error, DB untouched.
3. Scanning a valid pass whose person was removed by a re-upload → "not on the list" + one tap to spot-register with email prefilled.
4. Two desks act on the same person → endpoint sets explicit state (`entered: boolean`), never blind toggles.
5. Non-pass QR (URL, wifi code, tampered sig) → "Not a valid Alumni Meet pass", scanner keeps running.

---

### Task 1: Scaffold + QR codec
**Files:** create `package.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `src/lib/qr.ts`, `tests/qr.test.ts`
**Produces:** `normEmail(s: string): string`; `encodePass(email: string, secret: string): string`; `decodePass(payload: string, secret: string): { ok: true; email: string } | { ok: false; reason: 'format' | 'signature' }`
- [ ] Test: roundtrip `encodePass(' A@B.com ')` decodes to `a@b.com`; tampered sig → `signature`; `https://x` → `format`; payload starts with `AM26.`; middle segment is base64url of the email (readable).
- [ ] Implement with node `crypto` createHmac, `Buffer.toString('base64url')`.
- [ ] `npx vitest run` passes; commit.

### Task 2: CSV import parsing
**Files:** `src/lib/importCsv.ts`, `tests/importCsv.test.ts`, `tests/fixtures/form.csv` (synthetic rows, same headers as real export incl. trailing spaces, a duplicate email, declined row, multi-value batch/branch)
**Produces:** `type ParsedRow = { email; name; phone; branchRaw; branches: string[]; batchRaw; batches: string[]; attending: 'yes'|'maybe'|'declined'; companions; message; submittedAt: string|null }`; `parseFormCsv(text: string): { rows: ParsedRow[]; warnings: string[] }` (throws `ImportError` on missing name/email column); `normalizeBranch(s): string`; `parseBatches(s): string[]`.
- [ ] Tests: duplicate email keeps latest Timestamp (`M/D/YYYY H:mm:ss` form format); `"2013 Passout batch;2026 Passout batch"` → `['2013','2026']`; `Staff` → `['Staff']`; `BTech EAC`→`Btech EAC`, `B tech Aero`→`Btech Aero`, `CSE AI`/`Btech-CSE(AI)`→`Btech CSE (AI)`; attending mapping; BOM+CRLF ok; missing email header throws.
- [ ] Implement with papaparse, header keyword matching; commit.

### Task 3: DB + merge + queries
**Files:** `src/lib/db.ts`, `src/lib/attendees.ts`, `tests/attendees.test.ts`
**Produces:** `getDb(path?)`; `findByEmail(email)`; `setEntered(email, entered: boolean): Attendee`; `searchAttendees(q)`; `createSpot(input, markEntered)`; `previewReplace(rows): {added, updated, removed, keptEntered}`; `applyReplace(rows): same`; `stats(): {registered, entered, yes, maybe, declined, spot, byBatch, byBranch, timeline, recent}`; `enteredDirectory(): {name, batches, branches, batchRaw, branchRaw}[]`; `type Attendee` (spec table + `notInLatest: boolean`).
- [ ] Tests (`:memory:` db): replace keeps `entered_at` for surviving email; spot row survives replace; spot email present in file → updated, entry kept, source stays spot; missing un-entered form row deleted; missing entered form row kept with `notInLatest`; `setEntered` idempotent; stats excludes declined from registered.
- [ ] Implement in a single transaction; commit.

### Task 4: Sessions + API routes
**Files:** `src/lib/session.ts`, `src/app/api/**/route.ts`
**Produces:** cookies `am_alum` (60d) / `am_admin` (24h) signed with SESSION_SECRET; routes: `POST /api/login`, `POST /api/logout`, `GET /api/here`, `POST /api/admin/login` (throttle 10/10min per IP), `POST /api/admin/logout`, `POST /api/admin/scan {payload}` → attendee|error, `POST /api/admin/entered {email, entered}`, `GET /api/admin/search?q`, `POST /api/admin/spot`, `POST /api/admin/upload?mode=preview|apply` (multipart), `GET /api/admin/stats`, `GET /api/admin/export.csv`, `GET /api/health`.
- [ ] Test session sign/verify + tamper rejection; commit.

### Task 5: Alumni UI
**Files:** `src/app/(alumni)/*`, `src/components/art/*` (SVG: swirl paper, torn panel, leaves, retro lettering, campus line-art), `src/content/agenda.ts`, `public/sw.js`, `src/app/globals.css`
- [ ] `/` login hero, `/home`, `/pass` (ticket + QR SVG + Save PNG + credit stamp), `/here` (toggles). Service worker caches `/pass`. Screens verified at 390px and desktop.

### Task 6: Admin UI
**Files:** `src/app/admin/*`
- [ ] login, dashboard (counts, timeline, breakdowns, recent, search), scan (camera + result card + undo toast + search), register, upload (preview → confirm), export link. Verified via browser.

### Task 7: Docker + deploy
**Files:** `Dockerfile`, `docker-compose.yml`, `scripts/backup.sh`, `.env.example`, `DEPLOY.md`
- [ ] Build locally, rsync to `~/alumni-meet` on VM, create `.env`, `docker compose up -d --build`, health ok on :3100, quick tunnel smoke test incl. camera; commit.
