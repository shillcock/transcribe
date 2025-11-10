# Code Standards for Agents

This file defines how code/LLM agents should work in this repository. It complements the project’s coding standards and provides practical, repo‑specific guardrails and workflows.

For full lint/format standards, read: **[`docs/ai/ultracite-standards.md`](docs/ai/ultracite-standards.md)**.

---

## Scope & Precedence

- These instructions apply to the entire repo unless a deeper `AGENTS.md` appears (none currently). Deeper files override this one in their subtree.
- Follow the existing code’s style and patterns. Prefer minimal, surgical changes over broad refactors.
- Keep changes focused on the task at hand. Avoid unrelated edits and drive‑by “cleanup”.

---

## Tooling & Commands

- Package manager: **Bun** (enforced). Do not use npm/pnpm/yarn.
  - Install deps: `bun install`
  - Run scripts: `bun run <script>` (or `bun <script>`)
- Lint/format: **Ultracite/Biome**
  - Check: `bun run check`
  - Fix: `bun run fix` (prefer) / `bun run fix:unsafe` (last resort)
- Typecheck: `bun run typecheck`
- Unit tests (Vitest): `bun run test`
- Dev server (Vite): `bun run dev`

See also: `.cursor/rules/bun-package-manager.mdc`, `lefthook.yml`, and `biome.jsonc` for project‑wide expectations.

---

## PocketBase Workflow (Important)

This repo includes a local PocketBase backend with scripts and hooks.

- Start backend: `bun run pb` (dev) or `bun run pb:test` (test port)
- Download/setup:
  - `bun run pb:download` → fetch binary
  - `bun run pb:setup` → create admin + initial data
- Migrations:
  - Create: `bun run pb:migrate:create "<name>"`
  - Apply (usually auto on start): `bun run pb:migrate:up`
  - Rollback last: `bun run pb:migrate:down`
  - Status: `bun run pb:migrate:status`
- Type generation (after schema changes): `bun run pb:typegen` → updates `src/types/pocketbase.ts`

Agent guardrails:
- Never edit `pb/pb_data` directly or commit generated DB artifacts.
- Prefer code‑based migrations in `pb/pb_migrations/` over ad‑hoc manual changes.
- Treat schema changes as infrastructure: add migration + rollback, run PB, then regenerate types.
- Keep security hooks intact (`pb/pb_hooks/*`). If you change them, explain why and test locally.

References:
- `docs/POCKETBASE_MIGRATIONS.md`
- `docs/POCKETBASE_COLLECTION_RULES.md`
- `docs/ai/pocketbase-typescript-agents.md`

---

## Coding Expectations

- TypeScript first: strong types, meaningful names, early returns, clear intent.
- React: function components, correct hook deps, semantic HTML, accessibility.
- Errors: throw `Error` with context; handle async with `try/catch`; remove `console.*` in non‑test code.
- Performance/security conventions per **Ultracite** (see standards doc and `biome.jsonc`).

Do:
- Keep patches minimal and localized.
- Match existing file/module structure and naming.
- Update or add tests when changing behavior.
- Update docs when changing workflows or schema.

Don’t:
- Reformat unrelated files or perform global renames.
- Introduce new toolchains or package managers.
- Commit secrets or environment values. Use `.env` and `src/env.ts` (T3 Env) patterns.

---

## Validate Before Handoff

Run locally and ensure the basics are green:

1. `bun run check` (lint/format) – should pass or be auto‑fixable
2. `bun run typecheck` – no type errors
3. `bun run test` – unit tests pass
4. If schema changed: start PB (`bun run pb`) to auto‑apply migrations, then `bun run pb:typegen`

If adding Playwright tests, keep them fast and scoped. Don’t add flaky or long‑running e2e unless requested.

---

## Auth & Security Notes

- Auth flows live under `src/auth/*` with tests in `src/auth/__tests__/*`.
- Backend hardening lives in `pb/pb_hooks/*` and `docs/SECURITY.md`.
- If you touch auth, also verify:
  - JWT refresh still works (`src/auth/jwt.ts`)
  - Context and hooks remain stable (`src/auth/auth-context.tsx`, `src/auth/use-auth.ts`)
  - UI flow works: login/register/logout routes

---

## Communication & Documentation

- When proposing schema or security changes, surface a clear plan and rationale.
- Where helpful, include generated migration code snippets for review (see `docs/ai/pocketbase-typescript-agents.md`).
- Keep `README.md` and relevant docs under `docs/` up to date when workflows change.

---

## Quick Links

- Lint/format standards: `docs/ai/ultracite-standards.md`
- PocketBase agent guide: `docs/ai/pocketbase-typescript-agents.md`
- Migrations: `docs/POCKETBASE_MIGRATIONS.md`
- Collection rules: `docs/POCKETBASE_COLLECTION_RULES.md`
- Security: `docs/SECURITY.md`

If anything here conflicts with explicit task instructions, follow the task’s instructions and call out the exception in your notes.
