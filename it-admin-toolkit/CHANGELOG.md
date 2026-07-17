# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Developer tooling: ESLint (flat config) and Prettier with matching scripts
  (`lint`, `lint:fix`, `format`, `format:check`).
- `.editorconfig`, `.gitattributes`, and `.nvmrc` for consistent editors and
  Node version.
- VS Code workspace settings and recommended extensions (`.vscode/`).
- GitHub Actions CI workflow (install → build → lint) on push and pull request.
- Project docs: `CONTRIBUTING.md`, `ROADMAP.md`, `CHANGELOG.md`, and an MIT
  `LICENSE`.
- `CLAUDE.md` guidance for AI-assisted contributions.

## [0.1.0]

### Added

- Initial IT Admin Toolkit: web (React + Vite) and API (Express) monorepo with
  IP calculator, scanner, config viewer, network utilities, script library,
  downloads hub, and extra tools.

[Unreleased]: https://github.com/enimdee/it-tools/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/enimdee/it-tools/releases/tag/v0.1.0
