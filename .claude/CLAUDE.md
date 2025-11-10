# PocketBase Full-Stack Project Guide

This is a modern full-stack web application using **React 19** with **TanStack Router** for the frontend and **PocketBase** for the backend, both managed with **Bun**.

## Quick Start

**Always use Bun, never npm/npx/pnpm:**
- `bun run dev` - Start frontend dev server (port 3000)
- `bun run pb` - Start PocketBase server (port 8090)
- `bun run fix` - Format & lint with Ultracite
- `bun run pb:typegen` - Generate TypeScript types from PocketBase schema

## Project Structure

```
src/                  # React frontend
├── routes/          # File-based routing (TanStack Router)
├── components/      # React components & Shadcn UI
├── lib/             # Utilities & stores
└── env.ts           # T3 Env (type-safe env vars)

pb/                  # PocketBase backend
├── hooks/           # Server-side JS logic
├── pb_data/         # Main database (gitignored)
├── pb_data_test/    # Test database (gitignored)
└── scripts/         # Setup/download scripts

docs/ai/            # Documentation for AI development
```

## PocketBase Backend

### Local Development
- Version pinned in `.pb-version` (currently 0.24.0)
- Binary downloaded/managed by Bun scripts
- Dev server: `bun run pb` (port 8090)
- Test DB: `pb_data_test/` for safe testing

### Server-Side Hooks
JavaScript hooks in `pb/hooks/` handle server logic. Available globals:
- `onRecordAuthRequest` - Auth hook
- `onRecordCreateRequest`, `onRecordUpdateRequest`, `onRecordDeleteRequest`
- `onBeforeServe` - Initialization hook
- `BadRequestError` - Error handling
- `cronAdd` - Scheduled tasks
- `$os` - OS utilities

### Type Generation
1. Modify collections in PocketBase UI
2. Run `bun run pb:typegen`
3. Import generated types from `pb-types.ts`

For comprehensive guides on deployment, SDK usage, and integration patterns, see `docs/ai/`.

## Frontend Stack

### React 19
- Use ref as prop (no `React.forwardRef`)
- Function components, hooks at top level
- Strict null checks enabled

### TanStack Router
- File-based routing in `src/routes/`
- Code splitting automatic
- Type-safe route definitions

### Styling & Components
- **Tailwind CSS v4** with Vite plugin
- **Shadcn UI** (New York style, Lucide icons)
- Add components: `bunx shadcn add <component>`
- Use `cn()` utility for conditional classes
- Component locations:
  - `src/components/ui/` - Shadcn components (don't modify directly)
  - `src/components/` - Custom components

### Type-Safe Config
- **T3 Env** - Environment variables with Zod validation
- Path alias: `@/*` → `./src/*`

## Code Standards

See `docs/ai/ultracite-standards.md` for complete Ultracite standards.

Key project-specific notes:
- **Always Bun**: No npm/npx/pnpm commands
- **TypeScript**: Strict mode with strict null checks
- **React 19**: Use ref as prop
- **Formatting**: Run `bun run fix` before commit
- **Git hooks**: Lefthook runs auto-format + typecheck on pre-commit
