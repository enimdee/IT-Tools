# CLAUDE.md

Guidance for AI assistants (and humans) working in this repository.

## What this is

**IT Admin Toolkit** — a browser-based collection of tools for internal IT
teams, run on a LAN. It is an npm-workspaces monorepo.

| Path | Package | Stack |
|---|---|---|
| `apps/web` | `@toolkit/web` | React 18, Vite, TypeScript, Tailwind CSS |
| `apps/api` | `@toolkit/api` | Node.js, Express, TypeScript, better-sqlite3 |
| `packages/shared` | `@toolkit/shared` | Shared types/helpers (Zod schemas) |

## Common commands

Run these from the repository root (`it-admin-toolkit/`):

```bash
npm install        # install all workspaces
npm run dev        # web + api in watch mode
npm run build      # build shared → web → api (must pass)
npm run start      # run the built API (serves the web build)
npm run lint       # ESLint — must have 0 errors (warnings are allowed)
npm run format     # Prettier — rewrite files
```

## Conventions

- **TypeScript strict mode** is on (`tsconfig.base.json`). Prefer explicit types
  at module boundaries; validate external input with Zod.
- **Formatting** is owned by Prettier (`.prettierrc.json`) — do not hand-format
  or add stylistic ESLint rules that conflict with it.
- **Linting** is intentionally lenient: most rules are warnings so the build
  stays green. Do not silence warnings by disabling rules wholesale; fix the
  code or leave a clear `eslint-disable` with a reason. Do not introduce new
  ESLint **errors**.
- **ESM everywhere** — `apps/*` and `packages/*` use `"type": "module"`. The
  only intentional CommonJS file is `eslint.config.js`.
- Keep changes scoped to one concern per commit; write imperative commit
  messages.

## Before you commit

1. `npm run build` passes.
2. `npm run lint` reports **0 errors** (warnings OK).
3. Never commit secrets — copy `.env.example` to `.env` locally; `.env` is
   gitignored.

## Security notes

This app performs network operations (scans, ping, port checks). Respect the
guardrails in the API — public-range scanning is gated behind
`ALLOW_PUBLIC_SCAN`, and network calls are rate-limited. Don't remove these
without a deliberate reason.
