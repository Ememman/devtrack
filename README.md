<div align="center">

# DevTrack

**Personal Developer Journey, 24/7 GitHub & CI/DORA Analytics, IDE Telemetry & Desktop Productivity Platform**

[![Live Demo](https://img.shields.io/badge/Live%20App-Vercel-FF7133?style=for-the-badge&logo=vercel&logoColor=white)](https://devtrack-dun-gamma.vercel.app)
[![API Status](https://img.shields.io/badge/API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)](https://devtrack-vqsz.onrender.com/api/v1/health)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![pnpm](https://img.shields.io/badge/pnpm-Monorepo-F69220?style=for-the-badge&logo=pnpm&logoColor=white)](https://pnpm.io/)

> *"Don't just track how much time I spend coding. Track what I build, what I learn, how I work, where my time goes, and how I evolve as a developer."*

</div>

---

## About DevTrack

**DevTrack** is a privacy-first, full-stack personal developer analytics platform built as a **TypeScript pnpm workspaces monorepo** uniting **5 applications** and **4 shared packages**: a **Next.js 16** web dashboard, a **NestJS 11 + MongoDB Atlas (Mongoose 9)** REST API, an **Electron 45** Windows desktop companion, a **Chrome/Edge Manifest V3** browser extension, and a strictly opt-in **VS Code** IDE telemetry extension.

Every sensor is **100% opt-in**, redacted locally before leaving your machine, and exportable or erasable in one step—never collecting source code, file contents, keystrokes, screenshots, or incognito sessions.

---

## Key Features

### 1. 24/7 GitHub, Attention Inbox & CI/DORA Analytics
- **Always-on GitHub tracking** via REST + GraphQL + **HMAC-SHA256** verified webhooks, durable background jobs, and TTL `SyncLock` concurrency protection (scoped to personal & collaborator repos).
- **Attention Inbox** triaging failing CI runs, pending PR reviews, and stale pull requests.
- **CI/DORA Engineering Metrics** tracking workflow pass rates, deployment frequency, change lead time, and MTTR.
- **Multi-year Contribution Heatmap** plus searchable, paginated views for **Repositories**, **Commits**, **Pull Requests**, **Issues**, and **Technologies**.

### 2. Opt-In Desktop, Browser & VS Code Telemetry
- **Windows Companion (`apps/desktop` — Electron 45):** Real Win32 foreground window & idle/lock/sleep detection, automatic working schedules, global `Ctrl+Shift+P` instant privacy pause, local redaction (drops password managers/banking apps and strips chat/email titles), DPAPI `safeStorage`, disk-backed offline queue with poison-message quarantine, and floating Focus overlay.
- **Chrome / Edge Extension (`apps/browser-extension` — Manifest V3):** Strict domain allow-list tracking, active foreground window only, skips incognito completely, and coordinates via the loopback bridge (`127.0.0.1:47891`) with pinned extension ID + rotatable secret to prevent double-counting.
- **VS Code Extension (`apps/vscode-extension`):** Strictly opt-in coding rhythm per workspace basename, `languageId`, and optional Git branch—authenticated with scoped `dt_pat_*` (`write:ide`) tokens stored in the OS keychain and backed by a 500-cap offline FIFO buffer.

### 3. Productivity, Calendar Deep Work & Developer Journey
- **Overlap-Free DST-Safe Time Engine:** Deterministic Focus Score (0–100), daily unified timeline, custom classification packs, and manual time correction (split/merge/undo).
- **Calendar Deep Work:** Read-only `.ics` feed sync measuring meeting load vs. uninterrupted `>= 90m` focus windows (strips attendee emails and meeting links).
- **Developer Journey & Offline Tools:** Projects & Milestones, Developer Journal, one-click Auto-Standup digests, Focus Sessions (in-app + Picture-in-Picture + Electron sync), Goals, uncapped multiplier Achievements, Snippets, and an offline Dev Toolbox.
- **Weekly Recap, Monthly/Yearly Wrapped & Opt-In AI Summaries:** WoW deltas, animated Wrapped story decks, 1080×1920 PNG cards, repo-masked public share links, and **SHA-256 preview-locked** AI summaries with `$0` deterministic local synthesis.
- **Obsidian Ember UX:** Dual Light/Dark/System themes, **5 languages** (`EN`, `FIL`, `中文`, `日本語`, `한국어`), `Ctrl+K` Command Palette, and WCAG 2.1 AA accessibility.

### 4. Security, Privacy & Governance
- Memory-only JWT access tokens + rotating `HttpOnly` refresh cookies, double-submit CSRF protection, **Google & GitHub OAuth 2.0**, **WebAuthn Passkeys**, **TOTP 2FA**, and scoped `dt_pat_*` API keys.
- **AES-256-GCM** versioned `kid`-tagged keyring for encrypted tokens at rest, NoSQL injection sanitization, Helmet/HSTS, rate limiting, and OpenAPI 3.1 docs.
- Formula-safe JSON/CSV data exports, dry-run data compaction, audit logs, and full cascade account wipe.

---

## System Architecture

```mermaid
flowchart LR
    GH["GitHub REST / GraphQL\n& HMAC Webhooks (24/7)"] --> API["NestJS 11 API\n(apps/api)"]
    EXT["Chrome / Edge MV3\n(apps/browser-extension)"] -->|"127.0.0.1:47891"| DESK["Electron 45 Companion\n(apps/desktop)"]
    DESK -->|"X-Device-Token\nOffline Queue"| API
    VSC["VS Code Extension\n(apps/vscode-extension)"] -->|"dt_pat_* (write:ide)"| API
    WEB["Next.js 16 Web App\n(apps/web)"] <-->|"JWT + HTTPS REST"| API
    API <--> DB[("MongoDB Atlas\n(Mongoose 9)")]
```

---

## Monorepo Structure

```text
devtrack/
├── apps/
│   ├── web/                  # Next.js 16 App Router dashboard (React 19, Tailwind CSS v4, TanStack Query, Recharts)
│   ├── api/                  # NestJS 11 REST API + Mongoose 9 + GitHub/OAuth/Calendar/AI/Telemetry engines
│   ├── desktop/              # Electron 45 Windows companion (Win32 tracker, privacy filter, offline queue, tray)
│   ├── browser-extension/    # Chrome / Microsoft Edge Manifest V3 allow-list domain tracker
│   └── vscode-extension/     # Strictly opt-in VS Code workspace/language/branch telemetry extension
├── packages/
│   ├── shared-types/         # Shared TypeScript interfaces & DTO contracts
│   ├── shared-utils/         # DST-safe date/timezone helpers & default working schedules
│   ├── validation/           # Shared Zod v4 validation schemas
│   └── config/               # Shared TypeScript compiler configurations
├── docs/                     # Architecture, DB schema, API, privacy & deployment guides
├── DEVTRACK_SYSTEM_REFERENCE.md
└── render.yaml               # Render deployment blueprint for apps/api
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Web Frontend** | Next.js 16 (App Router), React 19, TypeScript 5.8, Tailwind CSS v4, TanStack Query, React Hook Form, Zod v4, Recharts, Framer Motion, Radix UI, Lucide & Gravity UI Icons |
| **Backend API** | NestJS 11, TypeScript 5.8, MongoDB Atlas, Mongoose 9, Passport JWT + Refresh Rotation, WebAuthn Passkeys, TOTP 2FA, Zod v4, Helmet, Throttler, OpenAPI 3.1 |
| **Desktop & Extensions** | Electron 45 (Win32 APIs, DPAPI `safeStorage`, `electron-builder`), Chrome/Edge Manifest V3, VS Code Extension API |
| **Testing & CI/CD** | Vitest, `fast-check` property-based tests, GitHub Actions (CI, CodeQL, Desktop Releases, Deployments) |
| **Infrastructure** | MongoDB Atlas, Vercel (`apps/web`), Render (`apps/api`), pnpm Workspaces (Node.js 24 LTS) |

---

## Quick Start

### Prerequisites
- **Node.js** `24.x` LTS
- **pnpm** `>= 10`
- **MongoDB Atlas** cluster (or local MongoDB instance)

### 1. Clone & Install
```bash
git clone https://github.com/Ememman/devtrack.git
cd devtrack
pnpm install
pnpm build:packages
```

### 2. Configure Environment Variables
- **Backend (`apps/api/.env`):** Copy `.env.example` to `apps/api/.env` and configure `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ENCRYPTION_KEY`, and your GitHub/Google OAuth credentials.
- **Frontend (`apps/web/.env.local`):** Set `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1` (and `NEXT_PUBLIC_SITE_URL` for production SEO/OpenGraph metadata).

### 3. Run Locally
```bash
# Start both NestJS API (http://localhost:4000/api/v1) and Next.js Web (http://localhost:3000)
pnpm dev

# Run individually
pnpm dev:api
pnpm dev:web

# Start the Electron Windows desktop companion
pnpm --filter @devtrack/desktop dev

# Build the Chrome/Edge browser extension (load apps/browser-extension/dist as unpacked)
pnpm --filter @devtrack/browser-extension build

# Build the VS Code extension
pnpm --filter @devtrack/vscode-extension build
```

### 4. Verify & Test
```bash
pnpm typecheck
pnpm test
pnpm build
```

---

## Documentation

- [Complete System Reference](./DEVTRACK_SYSTEM_REFERENCE.md)
- [System Architecture](./docs/architecture.md)
- [Database Schema](./docs/database-schema.md)
- [API Documentation](./docs/api-documentation.md)
- [GitHub Integration](./docs/github-integration.md)
- [Desktop & Browser Tracking](./docs/desktop-tracking.md)
- [Deployment Guide (Vercel & Render)](./docs/deployment.md)
- [Development Roadmap](./docs/development-roadmap.md)

---

## Contributing, Security & License

- **Contributing:** See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup instructions, branch/commit conventions, and PR guidelines.
- **Code of Conduct:** Please review [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).
- **Security:** See [SECURITY.md](./SECURITY.md) for our security architecture and vulnerability reporting process.
- **License:** Released under the [MIT License](./LICENSE).
