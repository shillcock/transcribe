# Code Standards for WARP

This guide is for using Warp AI or Warp automations in this repository. For comprehensive guidance, see **`AGENTS.md`** and the project code standards in **[`docs/ai/ultracite-standards.md`](docs/ai/ultracite-standards.md)**.

---

## Quick Guidance (Warp)

- Prefer minimal, surgical changes; avoid unrelated refactors.
- Use Bun only:
  - Install: `bun install`
  - Lint/format: `bun run check` / `bun run fix`
  - Typecheck: `bun run typecheck`
  - Tests: `bun run test`
- PocketBase workflow:
  - Start: `bun run pb` (auto‑applies migrations)
  - Create migration: `bun run pb:migrate:create "<name>"`
  - Typegen after schema changes: `bun run pb:typegen`
- Don’t edit `pb/pb_data` directly; use migrations in `pb/pb_migrations/`.
- If changing auth or hooks under `pb/pb_hooks/`, document the rationale and test locally.

See full agent guidance: `AGENTS.md`
