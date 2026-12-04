# GLYPH web

The public AI-lab version of GLYPH: an arcade where visitors draw digits, train a small CNN in the browser, and then try to fool it.

## 1. What works

| Area | State |
|---|---|
| First-visit language gate | English, French, Arabic; cookie-backed; RTL |
| Guest-first play | Full loop without an account; optional Google save |
| Groups | Removed completely; no group UI, group IDs or class codes |
| Home | Personal dataset, best model, avatar, weekly XP and model boards |
| Classic | Adaptive 10-digit round; timer, quality meter, auto-save |
| **AI Trainer** | TensorFlow.js in the browser; 3 presets + advanced block controls |
| Training loop | Batched training, live loss/accuracy charts, cancel, confusion matrix, sample predictions |
| Model card | Validation accuracy, parameters, dataset size; saved to IndexedDB |
| **Fool ORACLE** | Loads the saved browser model, predicts the drawing, wins if ORACLE is wrong |
| Avatars | 2.5D DiceBear Voxel Art; colours, hair, outfit, glasses; saved to the profile |
| Public data | Accepted drawings tagged `source`, `session_type`, `consent_version`; player dataset + Lab dataset |
| Privacy | Consent banner, privacy page, no raw public wall without separate opt-in |
| Kiosk | Attract screen, guest start, idle reset, language switch |
| i18n | EN/FR/AR message dictionaries; Arabic fonts and logical CSS |

The official Lab 8 model is still a separate Python/Keras run on exported data. The browser model is the game model, not the graded model.

## 2. Run

Requirements: Node 24+, pnpm 11+.

```bash
pnpm install
pnpm dev --port 3100
```

Open <http://localhost:3100>. The app is currently served on 3100; add that origin to the Google OAuth client if you want to test Google sign-in.

For a fresh checkout:

```bash
cp .env.example .env.local
# fill in the values
pnpm dev
```

Production build:

```bash
pnpm build
pnpm start
```

## 3. Deploy to Cloudflare

The project deploys as a Cloudflare Worker through `vinext`.

```bash
npx vinext-cloudflare deploy
```

`worker/index.ts` is the Worker entry. It copies Cloudflare bindings into
`globalThis.__GLYPH_ENV` before handing the request to vinext, because the
Worker runtime does not populate `process.env` from text/secret bindings.
`lib/env.ts` is the single server-side accessor; it checks that bridge first and
falls back to `process.env` for local Next.js.

`cloudflare.config.ts` declares the text bindings that are safe to keep in the
Worker configuration. For the current demo it also carries the DB password and
`AUTH_SECRET` as text bindings so the deployment works without dashboard steps.
Before a real launch, move `SURREAL_PASS` and `AUTH_SECRET` to encrypted Worker
secrets and remove those two text bindings.

After deploying, these endpoints should answer:

- `https://web.frihaouimohamed.workers.dev/api/health` → `{"ok":true,"db":"up"}`
- `https://web.frihaouimohamed.workers.dev/api/stats` → JSON

### Google origins

In **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client IDs
→ your Web client**, set:

**Authorized JavaScript origins**

```text
http://localhost:3100
https://web.frihaouimohamed.workers.dev
```

**Authorized redirect URIs**

Leave empty. Google Identity Services renders the button and returns an ID
token to the page; this app does not use an OAuth redirect.

If the OAuth app is in Testing, add the Google account under **Test users**.
After saving, wait a few minutes and hard-refresh the auth page.

### Worker headers

`next.config.ts` and `worker/index.ts` set:

```text
Cross-Origin-Opener-Policy: same-origin-allow-popups
```

This is required for the Google popup/postMessage handshake. A strict
`same-origin` COOP policy blocks it.

## 3. Environment

| Variable | Purpose |
|---|---|
| `SURREAL_URL` | SurrealDB HTTP SQL endpoint |
| `SURREAL_RPC` | SurrealDB HTTP RPC endpoint |
| `SURREAL_NS` / `SURREAL_DB` | Namespace and database |
| `SURREAL_USER` / `SURREAL_PASS` | Scoped database user; not root |
| `GOOGLE_CLIENT_ID` / `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Same OAuth Web client ID |
| `GOOGLE_CLIENT_SECRET` | Reserved; the GIS ID-token flow does not use it |
| `AUTH_SECRET` | 32+ random bytes for the session JWT |
| `APP_URL` | Local or deployed origin |

The local `.env.local` is git-ignored. Never commit it.

## 4. Database

Apply in order from `../db/`:

1. `001_init.surql` — schema (no group table).
2. `002_seed.surql` — campaigns and model placeholder.
3. `003_public_pivot.surql` — adds provenance/avatar/model_run fields and removes any legacy group fields/table.

The running app uses the HTTP RPC endpoint and a scoped database user. It never uses the root account.

## 5. Google sign-in

Create a Web OAuth client and add the **Authorized JavaScript origins**:

- `http://localhost:3100`
- `http://localhost:3000` if used
- the production origin

No redirect URI is needed for the Google Identity Services ID-token flow. Put the client ID in both Google variables. `GOOGLE_CLIENT_SECRET` is reserved for a future code exchange and is not needed by this flow.

## 6. Browser training

- The trainer dynamically imports `@tensorflow/tfjs`; it is not in the landing bundle.
- Datasets are the visitor's accepted 28 × 28 PNGs, plus 200 augmented starter examples.
- The model zoo is Seedling, Lab LeNet and Wide; advanced mode exposes conv/dense blocks, learning rate, batch size, optimiser and dropout.
- Training currently uses the CPU backend with a batched loop for reliability and live charts. The backend is shown in the UI; a WebGL/WASM spike is the next performance step.
- Models are saved to IndexedDB. The latest model metadata is stored in `localStorage` under `glyph_latest_model` so Fool ORACLE can load it.
- The model board currently uses the browser validation split. A hidden server-scored test set is the next integrity step; do not present the current score as an official benchmark.

## 7. Translations and RTL

- Message dictionaries are in `lib/i18n.ts`; server helpers in `lib/i18n-server.ts`; client context in `components/I18nProvider.tsx`.
- Locale is stored in `glyph_locale`; the root layout sets `lang` and `dir`.
- Arabic display uses Cairo and body uses IBM Plex Sans Arabic; uppercase/tracking are disabled for Arabic.
- UI numerals are Western 0–9, matching the drawing targets; no Eastern Arabic numerals in class labels.
- The current translations need a native Arabic/French review before a public launch.
- RTL CSS is in `app/styles/site.css`; check the back arrows, charts, select controls and fixed bars when editing.

## 8. Public data and consent

Every accepted drawing is stored with:

- `source = "public"` (or `class` for class data),
- `session_type = "home" | "kiosk"`,
- `consent_version = "v1"`.

The consent banner and privacy page explain the use. Raw public drawings are not displayed on the wall without a separate display opt-in. A deletion request can exclude future exports; a model already trained cannot be un-trained.

Images are still stored as data URLs in `key_28`/`key_112`. Move them to object storage before scaling.

## 9. Known limits

- Model leaderboard is self-reported, not hidden-test scored.
- Image storage is temporary data URLs.
- The official export CLI and report statistics are not rebuilt for the new provenance fields yet.
- The trainer is CPU-first; WebGL/WASM benchmarking and a worker are next.
- Read ORACLE's Mind, model duels, daily model challenges and 3D avatars are P1.
- Native French/Arabic review is required before launch.

## 10. Security

- `.env.local` contains secrets and is ignored.
- Rotate the Google client secret and database root password that were shared during planning.
- Use a scoped database user in the app; keep root for provisioning.
- Add rate limiting before exposing the API publicly.

## 11. Next.js 16 notes

This project uses Cache Components. The old `export const dynamic = "force-dynamic"` and `export const runtime = "nodejs"` segment configs are rejected. Dynamic pages use `export const instant = false` and `await connection()`. Read `node_modules/next/dist/docs/` before changing routing/caching.
