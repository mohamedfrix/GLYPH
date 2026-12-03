# GLYPH database

SurrealDB 4 schema and seed data for the GLYPH web app.

## Apply

Run in order against the `glyph` namespace and `prod` database:

1. `001_init.surql` — tables, fields, indexes.
2. `002_seed.surql` — groups G1–G10, campaigns, model placeholder.

Use an owner-level database user for migrations; the running app should use a narrower runtime user.

## Tables

| Table | Purpose |
|---|---|
| `user` | Google identity, group, role, XP, streak. |
| `group` | G1–G10 and their colours. |
| `campaign` | Classic, daily style, boss and test splits. |
| `round` | One Classic round per player. |
| `submission` | A labelled digit: strokes, metrics, split, image keys, status. |
| `vote` | Reserved for labelling / review. |
| `boss_day` | Reserved for the daily boss target. |
| `model_version` | Reserved for the trained CNN versions. |
| `xp_event` | Auditable XP ledger. |

## Notes

- Tables are `SCHEMAFULL`.
- `submission.bbox` is `TYPE option<object> FLEXIBLE` because its keys are `x`, `y`, `w`, `h`.
- `submission.key_28` and `key_112` currently hold PNG data URLs. Move them to object storage before scaling.
- The seed is idempotent via `UPSERT`; re-running it resets group/campaign metadata but not user data.
- Test data was cleared after the first vertical-slice run; only the schema, 10 groups, campaigns and the model placeholder remain.
