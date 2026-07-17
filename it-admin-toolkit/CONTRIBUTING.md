# Contributing to IT Admin Toolkit

Thanks for taking the time to contribute! This document explains how to get a
local environment running and the conventions we follow.

## Prerequisites

- **Node.js 20+** (see [`.nvmrc`](./.nvmrc) — run `nvm use` to match)
- npm 10+ (ships with Node 20)

## Getting started

```bash
# Install all workspace dependencies
npm install

# Run web + api together in watch mode
npm run dev

# Build everything (shared → web → api)
npm run build
```

The project is an npm-workspaces monorepo:

| Path | Package | Description |
|---|---|---|
| `apps/web` | `@toolkit/web` | React 18 + Vite + Tailwind frontend |
| `apps/api` | `@toolkit/api` | Node.js + Express (TypeScript) backend |
| `packages/shared` | `@toolkit/shared` | Types and helpers shared across apps |

## Code style

Formatting and linting are enforced by Prettier and ESLint.

```bash
npm run lint          # report problems
npm run lint:fix      # auto-fix what can be fixed
npm run format        # rewrite files with Prettier
npm run format:check  # verify formatting without writing
```

- Formatting is owned by **Prettier** (see `.prettierrc.json`); ESLint does not
  fight it.
- Linting is intentionally lenient today — most rules are **warnings**, not
  errors, so the build stays green while we clean things up incrementally.
  Please avoid adding new warnings where you reasonably can.
- Editor defaults live in [`.editorconfig`](./.editorconfig) and
  [`.vscode/`](./.vscode); install the recommended extensions when prompted.

## Commit & pull requests

1. Create a feature branch off `main`.
2. Keep commits focused and write clear messages (imperative mood, e.g.
   "Add WHOIS lookup to network utilities").
3. Make sure `npm run build` and `npm run lint` both pass before opening a PR.
4. Describe what changed and why in the PR body.

## Reporting issues

When filing a bug, include steps to reproduce, what you expected, what actually
happened, and your environment (OS, Node version, browser). Never paste real
secrets — redact anything sensitive.
