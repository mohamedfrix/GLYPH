> **Product pivot (2026-12-04):** this README documents the pre-pivot vertical slice. The public AI-lab plan is at `../../plan/00-roadmap.md` and `../../plan/01-ai-trainer.md`. Group features are to be removed; do not extend them.

# GLYPH web

The Next.js application for **GLYPH**, the drawing arcade that collects handwritten digits for ENSIA's Deep Learning Lab 8.

## 1. What is implemented

This is the first vertical slice, not the full product.

| Area | State |
|---|---|
| Design tokens, fonts, neobrutalist components | Done; reuses `design/start/handoff`. |
| S1 landing | Done, with live counts from SurrealDB. |
| S2 sign-in | Google Identity Services button wired; guest round; group step. |
| S3 home | Done; stats, modes, hunger, quests, weekly board. |
| S4 Classic | Done; 560 × 560 canvas, 8 s timer, quality gate, undo/clear/grid/skip, auto-save. |
| Result | Done; XP, accepted count, stored thumbnails, guest sign-in prompt. |
| SurrealDB | Schema + seed groups/campaigns; scoped DB user; server-side queries. |
| Guest → Google | Guest round is merged into the Google account on sign-in (server-side). |
| Model / ORACLE | Not connected. The result screen says so. |
| Dex / Ranks | Placeholder screens; the navigation works. |
| Export / buckets | Not started. Images are temporarily stored as data URLs in `key_28` / `key_112`. |

The app collects real submissions into `submission` (`split = "enrich"`, `status = "accepted"`) and awards 10 XP per accepted digit, plus 20 XP for a complete 10-digit round.

## 2. Stack

- Next.js **16.5** (App Router, Turbopack, Cache Components), React 19, TypeScript strict.
- Tailwind CSS 4 plus the handoff CSS tokens/components.
- SurrealDB **4.x** (`glyph` / `prod` on SurrealDB Earth).
- Google Identity Services + `google-auth-library` for ID-token verification.
- `jose` for the signed session cookie; `zod` for request validation.

## 3. Run it

Requirements: Node 24+, pnpm 11+.

```bash
pnpm install
pnpm dev --port 3100
```

Open <http://localhost:3100>.

Port 3000 may already be used by another local app. If you use 3000 instead, add that origin to the Google OAuth client (see §5).

The existing local `.env.local` is already set up. For a fresh checkout:

```bash
cp .env.example .env.local
# fill in the values, then run pnpm dev
```

Production build:

```bash
pnpm build
pnpm start
```

## 4. Database

Apply the schema in order from `../db/`:

1. `001_init.surql` — schemafull tables and indexes.
2. `002_seed.surql` — groups G1–G10, campaigns, model version placeholder.

The app connects through `SURREAL_RPC` (the HTTP `/rpc` endpoint) and signs in as a **database-scoped user**, never as root. It caches the token in the server process and refreshes it after 55 minutes or on a 401.

The current database is clean of test data (0 users, 0 submissions) with the 10 groups seeded.

## 5. Google sign-in

Create a **Web application** OAuth client in Google Cloud Console. Add these **Authorized JavaScript origins**:

- `http://localhost:3100` for this dev server;
- `http://localhost:3000` if you use the default port;
- the production origin when deployed.

No redirect URI is needed for the Google Identity Services ID-token flow. Put the client ID in both `GOOGLE_CLIENT_ID` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`. `GOOGLE_CLIENT_SECRET` is reserved for a future server-side code exchange; this flow does not use it.

If the button shows `origin_mismatch`, the origin is missing from the OAuth client. If the server rejects the credential, check that the client ID in `.env.local` is the same client that issued it.

## 6. Routes

| Route | Purpose |
|---|---|
| `/` | Landing (S1) |
| `/auth` | Sign in (S2), group step |
| `/app` | Home (S3) |
| `/app/play` | Classic round (S4) |
| `/app/result/[id]` | Round result (S7 slice) |
| `/app/dex`, `/app/ranks`, `/app/me` | Placeholders |

API routes: `/api/auth/google`, `/api/auth/group`, `/api/auth/guest`, `/api/auth/session`, `/api/auth/logout`, `/api/rounds`, `/api/rounds/[id]/finish`, `/api/submissions`, `/api/stats`, `/api/health`.

## 7. Data and quality

- Canvas is 560 × 560; the client sends pointer strokes, ink ratio, bounding box, duration and pointer type.
- The quality gate requires 3–35% ink and a 140–504 px bounding box; the server checks the same ranges.
- Each round is limited to 10 accepted submissions server-side.
- The client renders 28 × 28 and 112 × 112 PNGs and sends them as data URLs. The server stores them in `key_28` and `key_112`.
- **Temporary:** the data contract expects object-storage keys. Moving these PNGs to a SurrealDB bucket (or another object store) is the next data milestone. Do not scale the current data-URL approach to the full class.

## 8. Security

- `.env.local` contains the DB password, Google client secret and `AUTH_SECRET`. It is git-ignored; never commit it.
- The DB root password and Google client secret were shared in the planning chat. **Rotate both** before a real launch. The app does not use the DB root password.
- The app uses the scoped database user `glyph_app` (OWNER on `glyph`). For production, create a separate runtime user with `EDITOR` for the app and keep `OWNER` only for migrations.
- Session cookies are HTTP-only, `SameSite=Lax`, and `Secure` in production.
- There is no rate limiting yet; add it before exposing the API publicly.

## 9. Next milestone

1. Complete a live Google sign-in test and confirm the guest merge with a real account.
2. Move images to a bucket, store object keys and a perceptual hash, and remove data URLs from the DB.
3. Add the Python export CLI (`tools/export.py`) and the manifest.
4. Connect the trained CNN and the reveal; then Daily, Boss and Blitz.
5. Build the full Dex, Ranks and share card; add server-side image checks and rate limiting.

## 10. Notes for the next Next.js agent

This project uses **Next.js 16 with Cache Components**. The old route-segment configs `export const dynamic = "force-dynamic"` and `export const runtime = "nodejs"` are rejected at compile time. Dynamic pages use:

```ts
import { connection } from "next/server";

export const instant = false;
await connection();
```

Do not add those old exports back. Read `node_modules/next/dist/docs/` before changing routing, caching or request APIs. Fonts are loaded with `next/font/google`.
