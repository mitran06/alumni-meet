# Alumni Meet 2026 — check-in app — design

Event: **Alumni Meet 2026, 19 Dec 2026, 4 PM onwards, Amrita Vishwa Vidyapeetham, Bengaluru campus.**
Target domain: `alumni.blr.amrita.edu` (Rochit fronts it with his proxy later). Hosted on the `alumni` VM (`alumniwebserver`, 172.30.25.211).

## Intent

About 110 alumni registered through a Google Form. At the venue each one opens this app, signs in with their email (no password), and shows a QR code at the desk. A desk volunteer, signed into the admin side with a shared password, scans it. That pulls up the person's details: the volunteer checks their physical ID against the name and marks them entered. Admins see registered vs. entered at a glance, can add walk-ins, and can re-upload the form export as more people register. Alumni also get the agenda and a "who's here" list of people already entered.

It must look like the event poster: cream swirl paper, a torn burnt-orange panel, retro lettering. Amrita branding applies to the logo. It must not look like a generic SaaS dashboard.

## Goals
- Fast, reliable desk check-in: scan, see the person, one tap, next.
- Alumni flow that works on any phone with zero friction: email, then pass.
- Admin can replace the attendee list from a fresh form export at any time without losing check-in state.
- Credit line "Made for Amrita Alumni by Mitran and Rochit" that most alumni will notice but that doesn't shout.

## Non-goals
- No OTP, password or email sending for alumni (decided: email-only; ID is checked at the desk).
- No per-admin accounts: one shared admin password.
- No admin-editable agenda. It's a placeholder in code until the real agenda arrives.
- No payments, emails/SMS, analytics, or multi-event support.

## Anti-goals (failure even if it "works")
- The desk becomes a bottleneck: slow scans, extra screens, or confirm dialogs on the hot path.
- A re-upload wipes who has already entered.
- Phone numbers or emails visible anywhere on the alumni side.
- A templated, generic look.

## Constraints
- VM: Ubuntu 22.04, Docker + compose available to the `alumni` user, **no sudo**. It already runs `token-verification` (Next.js + Postgres + cloudflared), which must not be touched.
- The camera (`getUserMedia`) needs **HTTPS**. The final HTTPS comes from Rochit's proxy. Until then, testing uses a temporary Cloudflare quick tunnel (`*.trycloudflare.com`, no account).
- Venue connectivity may be poor, so the alumni pass must still show offline once it has loaded.
- Personal data (phone numbers) is visible only to admins.

## Approaches considered
1. **Next.js + SQLite in one container (chosen).** One service plus a volume holding a single DB file; backups are a file copy. ~110 rows and a few desks writing are well within SQLite's range (WAL mode). Fewest moving parts on event day.
2. **Next.js + Postgres, mirroring token-verification.** Same ops pattern as the existing app, but two extra services (db, migrate) for no benefit at this size.
3. **Static frontend + Google Sheet as the backend.** No server to run, but scans would be slow and quota-limited, there's no real admin auth, and the venue network makes it worse. Rejected.

Choosing approach 1 was my call; the user handed the stack to me.

## Decisions made with the user
- **QR payload:** readable, not encrypted. `AM26.<base64url(lowercased email)>.<10-char base64url HMAC-SHA256(QR_SECRET, email)>`. It's keyed on email, so it stays stable across re-uploads. A scan with a bad signature or unknown prefix shows "Not a valid Alumni Meet pass".
- **Login:** email only, case-insensitive and trimmed. An unknown email shows a friendly "We couldn't find you. Please check with the registration desk." "Declined" people can still sign in.
- **Scan result card:** name (large), phone, batch, branch, "Coming with" (the form's companion text, as-is), the attending answer, and their message if one was left. Primary button: **Mark as entered**; when already entered it shows "Entered at 4:32 PM" and the button becomes **Mark as not entered**. No confirm dialog. After marking, a toast with Undo, and the scanner is ready for the next person.
- **Manual fallback:** admin search by name, email or phone, opening the same card.
- **CSV re-upload (admin):** the uploaded file **replaces** the form-sourced list:
  - Rows are keyed on lowercased email; for duplicates in the file, the latest Timestamp wins.
  - **Entry status is kept** for any email present in the new file.
  - **On-the-spot registrations are never deleted.** If a spot email appears in the file, the form data overwrites its details and its entry status is kept.
  - Form rows missing from the new file are deleted, **unless already entered**: those are kept and flagged "not in latest file" (builder's call, so an arrival is never lost).
- **Declined ("Sorry, can't make it") people:** imported, but excluded from "Registered". They get their own small "Declined" count and can still be checked in.
- **On-the-spot registration fields** (from the form): Name, Email (required, since it's the QR identity), Contact number, Branch (select from known branches + Other), Batch (passout year 2000–2026 or "Staff"), Who's accompanying (text). They're saved as source `spot` and marked entered immediately (checkbox, default on). If the email already exists, the form says so and opens the existing entry instead.
- **Offline pass:** a service worker caches `/pass` and its assets. The QR is rendered server-side as inline SVG, plus a "Save pass" button that downloads a PNG.
- **Who's here (alumni):** shows only people marked entered, with name, batch and branch (never phone or email). Toggles: "My batch" and "My branch", matching any overlap when a person has several values. Refreshes every ~20 s.
- **Agenda:** placeholder content in `src/content/agenda.ts`, to be replaced when the user sends the agenda.
- **Attribution:** "Made for Amrita Alumni by **Mitran** and **Rochit**". Mitran links to https://mitran.dev and Rochit to https://www.linkedin.com/in/rochit-madamanchi-6063731b1/. It's a stamp/sticker-style footer on alumni pages and the login page, sitting directly under the pass so people see it while waiting at the desk. Plain small text on admin pages.

## Data (from the Google Form export, 109 rows on 24 Nov)
Columns: `Timestamp, Name, Will you be attending…, Who else will be accompanying you?…, Branch , Batch  , Contact Number , Email Address, Any other message…`. Headers have trailing spaces, so match them by keywords (`timestamp`, `name`, `attending`, `accompany`, `branch`, `batch`, `contact`, `email`, `message`), not exact text. The upload rejects a file missing `name` or `email`, with a clear error.

- **Attending:** `Yes, I'll be there` → yes, `I will try` → maybe, `Sorry, can't make it` → declined. Spot entries → spot.
- **Batch:** multi-value, separated by `;`, e.g. `2013 Passout batch;2026 Passout batch`. Extract each 4-digit year; `Staff` is kept as `Staff`. Raw text is kept for display.
- **Branch:** multi-value, separated by `;`. Normalize case and spacing (`BTech EAC` = `Btech EAC`, `B tech Aero` → `Btech Aero`, `Btech-CSE(AI)` / `CSE AI` → `Btech CSE (AI)`). Keep anything unknown as-is. Raw text is kept for display.
- **Phone, companions and message:** shown as typed.

Table `attendees`: `id, email UNIQUE, name, phone, branch_raw, branches JSON, batch_raw, batches JSON, attending ('yes'|'maybe'|'declined'|'spot'), companions, message, source ('form'|'spot'), submitted_at, entered_at NULL, created_at, updated_at`.

## Screens
**Alumni** (mobile-first):
- `/`: email prompt over the poster hero ("Join us for the Alumni Meet 2026", date/venue line).
- `/home`: greeting, a big "Show my pass" button, Agenda, Who's here, sign out.
- `/pass`: ticket-style pass with a large QR, name, batch/branch, a perforation line and "Save pass". Includes the credit stamp.
- `/here`: the "Who's here" list with toggles.

**Admin**:
- `/admin/login`: shared password, with a simple in-memory throttle on attempts.
- `/admin`: dashboard.
  - Big numbers: Registered (yes + maybe + spot), Entered, Yes / Maybe split, Declined, Spot.
  - Entered-over-time strip; recent arrivals; breakdown by batch and branch.
  - Search across all attendees.
  - Export CSV.
- `/admin/scan`: full-screen camera scanner and the result card (the hot path). A search box is always reachable from here.
- `/admin/register`: on-the-spot form.
- `/admin/upload`: choose CSV → **preview** (new / updated / removed / kept-entered counts) → Confirm replace.

## Look
Taken from the poster:
- Cream paper `~#F5E6C4` with a faint swirl pattern (SVG background).
- Torn-edge burnt-orange panels `~#C2562B`, cream text on orange.
- Retro, rounded display lettering for headings (a Google display face in the poster's spirit, e.g. Shrikhand/Bagel Fat One), with a clean geometric sans for body (DM Sans, matching the poster's body text).
- Green leaf accents used sparingly.

Amrita branding (amrita.edu/branding, Jan 2024 guidelines):
- The official logo is used unaltered: the maroon `#A4123F` "chip" with the white logo plus "BENGALURU CAMPUS", as on the poster.
- Respect clear space; never recolor the logo.
- Open Sans for the campus-name lockup.

Admin side: same palette, but denser and calmer, with high-contrast numbers and a big tap-friendly scanner UI.

Assets: `assets-src/` (official red/white logo SVGs from webfiles.amrita.edu, the logo icon, and the campus photo from the VM).

## Security
- **Sessions:** signed httpOnly cookies (HMAC with `SESSION_SECRET`). Alumni session lasts 60 days and stores the email. Admin session lasts 24 h.
- **Admin access:** admin APIs check the admin cookie. Alumni APIs never return phone, email (other than the user's own) or companions.
- **Secrets:** `ADMIN_PASSWORD`, `SESSION_SECRET` and `QR_SECRET` come from `.env` on the VM (chmod 600), never committed.

## Deployment
- **Location:** `~/alumni-meet` on the VM, compose project `alumni-meet`, fully separate from token-verification.
- **Service `app`:** Next.js standalone build, with `TZ=Asia/Kolkata`. Publishes `0.0.0.0:3100` → 3000 for Rochit's proxy. SQLite lives at `/data/alumni.db` on a named volume.
- **Service `backup`:** an hourly `sqlite3 .backup` into `./backups`, keeping 48.
- **Profile `quicktunnel`:** `cloudflared tunnel --url http://app:3000` for a temporary HTTPS test link. Off by default.
- **Health:** `/api/health`.
- **Deploying:** copy the code from this repo (rsync), then `docker compose up -d --build`. No CI or auto-deploy for this one-off event.

## Testing
- Unit tests (vitest) for:
  - QR encode/verify/tamper handling;
  - CSV parsing on the real export's shape (headers, multi-value fields, the duplicate email, declined rows);
  - re-upload merge rules (entered kept, spot kept, removed rows deleted).
- Manual browser pass at phone and desktop widths: login → pass → scan (camera via the quick tunnel) → toggle entered → who's here → spot register → upload preview/replace. Screenshots go to the user before deploy.

## Left to the builder
- The exact display font, swirl pattern art, and torn-edge shapes, as long as they stay in the poster's spirit.
- The QR scanning library.
- Component structure and the styling approach.
- Micro-interactions on scan success.
