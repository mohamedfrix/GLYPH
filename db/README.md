# GLYPH database

SurrealDB 4 schema and seed for the public AI lab.

## Apply

Run in order against `glyph` / `prod`:

1. `001_init.surql` — tables, fields, indexes.
2. `002_seed.surql` — campaigns and model placeholder.
3. `003_public_pivot.surql` — provenance/avatar/model_run fields and removal of legacy group fields/table.

Use an owner-level user for migrations; the app runtime can use an editor-level user.

## Tables

| Table | Purpose |
|---|---|
| `user` | Identity, role, XP, streak, avatar seed/config, locale. |
| `campaign` | Classic, daily style, boss and test splits; source metadata. |
| `round` | One player round. |
| `submission` | Labelled digit: strokes, metrics, split, source/consent, image keys, status. |
| `model_run` | Browser-trained model cards for the public model board. |
| `xp_event` | Auditable XP ledger. |
| `vote`, `boss_day`, `model_version` | Reserved for review, boss schedule and official model versions. |

## Notes

- Tables are `SCHEMAFULL`.
- `submission.bbox` is `TYPE option<object> FLEXIBLE`.
- `submission.source` is `public` or `class`; `session_type` is `home` or `kiosk`; `consent_version` records the notice.
- There is no group table.
- `submission.key_28` and `key_112` currently hold PNG data URLs; move to object storage before scaling.
- The official lab model is separate from `model_run`; browser models are game artifacts.
