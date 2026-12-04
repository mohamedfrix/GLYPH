> **Product pivot (2026-12-04):** this repository contains the class-first capture slice. The public AI-lab direction — browser training, guest-first play, i18n/RTL, avatars and group removal — is planned in `../plan/00-roadmap.md` and `../plan/01-ai-trainer.md`. Do not extend the group features.

# Implementation workstream

| Field | Detail |
|---|---|
| **Purpose** | define where the code lives, how it is organised, and which document owns each part. |
| **Status** | vertical slice running. S1–S4 + result are implemented against SurrealDB; model, export and buckets are next. |

---

## 1. Layout

```
solutions/
├── web/                     Next.js 16 application
│   ├── app/                 routes, pages, API handlers
│   ├── components/          shared UI
│   ├── lib/                 auth, session, SurrealDB, users
│   ├── public/              handoff brand, icons, digits, patterns
│   ├── README.md            setup and current scope
│   └── .env.example         environment template
└── db/
    ├── 001_init.surql       schema
    ├── 002_seed.surql       groups, campaigns, model placeholder
    └── README.md            apply order and table notes
```

`tools/export.py` and `tests/` are not created yet.

---

## 2. Conventions

- TypeScript strict mode.
- Zod schemas validate every API body.
- No database credentials in the browser.
- XP, round limits and data writes are server-side only.
- Every mutation checks the session and the round ownership.
- Server components by default; client components only for the canvas, Google button and local UI state.
- British spelling in documentation and copy.

---

## 3. Document to code map

| Area | Document | Code location |
|---|---|---|
| Product scope | `../docs/01-product.md` | — |
| Game rules | `../docs/02-game-ux.md` | `web/app`, `web/lib/users.ts` |
| Visual tokens | `../docs/03-visual-design.md` | `web/app/styles`, `web/public` |
| Data contract | `../docs/04-data.md` | `web/app/api`, `db` |
| Architecture | `../docs/05-engineering.md` | `web/lib`, `web/app/api` |
| Export | `../docs/04-data.md` §10 | `tools/export.py` (not started) |
| Lab mapping | `../docs/06-lab-alignment.md` | — |
| Order of work | `../plan/00-roadmap.md` | — |

---

## 4. Local setup

Follow `web/README.md` §3.

Short version:

```bash
cd web
pnpm install
pnpm dev --port 3100
```

The database is provisioned; see `db/README.md` for a fresh apply.

---

## 5. Status

| Item | State |
|---|---|
| Repository | initialised at `solutions/` |
| Schema | applied; 10 groups and campaigns seeded |
| Web app | S1 landing, S2 auth/group, S3 home, S4 Classic, result |
| Guest flow | works and merges into a Google account on sign-in |
| Image storage | temporary data URLs in `submission.key_28` / `key_112`; bucket pending |
| Model | not connected |
| Export CLI | not started |
| Tests | not started; manual smoke tests run against the live DB |
