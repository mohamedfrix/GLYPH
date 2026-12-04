# Implementation workstream

| Field | Detail |
|---|---|
| **Purpose** | where the code lives, how it is organised, and which document owns each part. |
| **Status** | public AI-lab vertical slice implemented; trainer, i18n, avatars, Fool ORACLE and kiosk are in place. |

---

## 1. Layout

```
solutions/
├── web/                     Next.js 16 application
│   ├── app/                 routes, API handlers
│   ├── components/          shared client/server UI
│   ├── lib/                 auth, session, DB, i18n, avatars, challenge
│   ├── public/              brand, icons, digits, patterns
│   └── README.md            setup, scope and limits
└── db/
    ├── 001_init.surql       schema
    ├── 002_seed.surql       campaigns/model placeholder
    ├── 003_public_pivot.surql provenance, avatars, model runs; legacy group removal
    └── README.md
```

## 2. Conventions

- TypeScript strict; Zod validates API bodies.
- No credentials in the browser.
- Server-side XP, round limits, provenance and session checks.
- Public copy talks about the player's own dataset/model; global class counts stay internal.
- British spelling in documentation.
- `next-intl` was not required; the app uses a cookie-backed message dictionary with server helpers and a client context, so locale routing does not rewrite every URL.

## 3. Document to code map

| Area | Document | Code |
|---|---|---|
| Product direction | `../plan/01-ai-trainer.md` | — |
| Visual tokens | `../design/start/handoff` | `web/app/styles`, `web/public` |
| Game rules | `../plan/00-roadmap.md` | `web/app`, `web/lib/challenge.ts` |
| Data/provenance | `../docs/04-data.md` + `db/003_public_pivot.surql` | `web/app/api`, `db` |
| Architecture | `../docs/05-engineering.md` | `web/lib` |
| Browser trainer | `../plan/01-ai-trainer.md` §3 | `web/app/app/trainer` |
| i18n/RTL | `../plan/01-ai-trainer.md` §6 | `web/lib/i18n*`, `web/app/layout.tsx` |
| Avatars | `../plan/01-ai-trainer.md` §7 | `web/lib/avatar.ts`, `web/app/api/avatar` |

## 4. Local setup

Follow `web/README.md`. The database is provisioned; apply `db/001`–`003` for a fresh instance.

## 5. Status

| Item | State |
|---|---|
| Repository | initialised at `solutions/` |
| Groups | removed from schema, auth, home, ranks and copy |
| Guest-first | `/start`, guest profiles, optional Google save |
| i18n | EN/FR/AR; first-visit gate; Arabic RTL and fonts |
| AI Trainer | browser TF.js, 3 presets + advanced blocks, live charts, saved model |
| Model board | implemented; self-reported validation, hidden test pending |
| Fool ORACLE | implemented using the saved browser model |
| 2.5D avatar | DiceBear Voxel Art, stored per user |
| Public data | source/session/consent tags; consent and privacy pages |
| Kiosk | attract, guest start, idle reset |
| Object storage | pending; images remain data URLs |
| Export CLI / tests | pending for the new provenance fields |

## 6. Next engineering

1. Hidden-test model scoring and anti-abuse.
2. Move images to object storage and rebuild the export CLI.
3. TF.js backend spike (WebGL/WASM worker) and mobile performance.
4. Native French/Arabic review.
5. Read ORACLE's Mind, model duels and 3D avatars.
