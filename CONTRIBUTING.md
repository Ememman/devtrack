# Contributing to DevTrack

Thank you for your interest in contributing to **DevTrack**! Every contribution—whether it's a bug fix, feature enhancement, documentation improvement, or issue report—helps make DevTrack better.

Please read our [Code of Conduct](./CODE_OF_CONDUCT.md) before participating.

---

## Ways to Contribute

- **Report bugs** by opening a clear GitHub Issue with reproduction steps, environment details, and screenshots/logs.
- **Suggest features** aligned with DevTrack's core vision (GitHub analytics, desktop productivity tracking, developer journey, and Wrapped reports).
- **Improve documentation** in `README.md` or `docs/`.
- **Submit pull requests** for bug fixes or enhancements.

---

## Development Setup

### Prerequisites
- **Node.js** `>= 20` (LTS 22 recommended)
- **pnpm** `>= 10`
- **MongoDB** (Atlas cluster or local instance)

### Local Installation

1. **Fork and clone the repository:**
   ```bash
   git clone https://github.com/<your-username>/devtrack.git
   cd devtrack
   ```

2. **Install dependencies and build shared packages:**
   ```bash
   pnpm install
   pnpm build:packages
   ```

3. **Configure environment variables:**
   - Copy `.env.example` to `apps/api/.env` and fill in your local values (`MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ENCRYPTION_KEY`, and optional OAuth credentials).
   - Copy `apps/web/.env.example` to `apps/web/.env.local`.

4. **Start the development servers:**
   ```bash
   # Start both API (port 4000) and Web (port 3000)
   pnpm dev

   # Optional: Run Electron Windows companion
   pnpm --filter @devtrack/desktop dev

   # Optional: Build Chrome/Edge browser extension
   pnpm --filter @devtrack/browser-extension build
   ```

---

## Project Architecture

```text
devtrack/
├── apps/
│   ├── web/                 # Next.js App Router dashboard
│   ├── api/                 # NestJS REST API + MongoDB/Mongoose
│   ├── desktop/             # Electron Windows activity companion
│   └── browser-extension/   # Chrome/Edge Manifest V3 extension
├── packages/
│   ├── shared-types/        # Shared TypeScript interfaces
│   ├── shared-utils/        # Shared utilities & default schedule
│   ├── validation/          # Shared Zod validation schemas
│   └── config/              # Shared TypeScript presets
└── docs/                    # Architecture, schema, API, deployment guides
```

---

## Development Principles

- **Real integrations only:** Never replace tracking or analytics with hardcoded/simulated data.
- **Privacy first:** Desktop and browser tracking must never capture keystrokes, source code, chat messages, passwords, or private browsing content.
- **Keep packages aligned:** If you change shared DTOs or types, update `packages/shared-types` / `packages/validation` and run `pnpm build:packages`.

---

## Branching & Commit Conventions

Use descriptive branch names:
- `feat/<short-description>` — new features
- `fix/<short-description>` — bug fixes
- `docs/<short-description>` — documentation updates
- `chore/<short-description>` — tooling, dependencies, CI
- `refactor/<short-description>` — code restructuring without behavior change

Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages:
```text
feat(web): add multi-year GitHub contribution inspector
fix(api): prevent duplicate merge event ingestion
docs(repo): add contributing guidelines and security policy
```

---

## Pull Request Checklist

Before opening a pull request, make sure all checks pass:

```bash
pnpm typecheck
pnpm test
pnpm build
```

- [ ] Code compiles cleanly with zero TypeScript errors (`pnpm typecheck`).
- [ ] All unit/integration tests pass (`pnpm test`).
- [ ] Production builds succeed (`pnpm build`).
- [ ] No secrets, `.env` files, or credentials are committed.
- [ ] New environment variables (if any) are documented in `.env.example`.
- [ ] PR description explains **what** changed, **why**, and includes screenshots for UI updates.
