<div align="center">

# DevTrack

**Personal Developer Journey, 24/7 GitHub Activity & Desktop Productivity Tracking Platform**

[![Live Demo](https://img.shields.io/badge/Live%20App-Vercel-FF7133?style=for-the-badge&logo=vercel&logoColor=white)](https://devtrack-dun-gamma.vercel.app)
[![API Status](https://img.shields.io/badge/API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)](https://devtrack-vqsz.onrender.com/api/v1/health)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![pnpm](https://img.shields.io/badge/pnpm-Monorepo-F69220?style=for-the-badge&logo=pnpm&logoColor=white)](https://pnpm.io/)

> *"Don't just track how much time I spend coding. Track what I build, what I learn, how I work, where my time goes, and how I evolve as a developer."*

</div>

---

## About DevTrack

**DevTrack** is a full-stack personal developer analytics platform built as a **pnpm workspaces monorepo** uniting four connected applications: a **Next.js** web dashboard, a **NestJS + MongoDB** REST API, a native **Electron Windows desktop companion**, and a **Chrome/Edge Manifest V3 browser extension**.

Unlike basic CRUD trackers or mock dashboards, DevTrack connects to **real GitHub APIs** (REST + GraphQL + Webhooks) 24/7 and uses **real Win32 foreground window and idle detection** during your configured working hours—automatically combining your engineering output, focus patterns, distractions, projects, journal entries, and **Monthly & Yearly Spotify Wrapped-style reports** into one workspace.

---

## Key Features

### 1. 24/7 GitHub Activity Tracking
- **Always-on tracking** independent of working hours, weekends, or whether the desktop companion is running.
- Full historical backfill, real-time **HMAC-SHA256 verified webhooks**, scheduled background fallback sync, and manual on-demand sync.
- **Multi-year GitHub Contribution Heatmap** powered by GitHub's GraphQL `contributionCalendar` (spanning from your GitHub join year to present, including private contribution counts and click-to-inspect daily activity).
- Detailed searchable, paginated views for **Repositories**, **Commits**, **Pull Requests**, **Issues**, **Releases**, and **Language/Tech breakdowns**.

### 2. Scheduled Windows Desktop Activity Companion (`apps/desktop`)
- Real Win32 foreground window detection (tracks **VS Code**, **Spotify**, **Discord**, browsers, terminals, and user-registered apps).
- **Smart classification engine** (`Productive`, `Neutral`, `Distracting`) with customizable rules—separates background Spotify playback from distractions and lets Discord be categorized flexibly.
- **Automatic working schedule** (default `Asia/Manila`: Mon 8:00 AM–5:00 PM, Tue–Fri 9:00 AM–6:00 PM, Sat–Sun disabled) with manual pause/resume.
- **Idle, Lock & Sleep detection** (configurable 5-minute idle threshold—idle time is never attributed as productive or distracting).
- Local privacy-preserving bridge (`127.0.0.1:47891`) that coordinates with the browser extension to prevent double-counting.

### 3. Chrome & Edge Browser Extension (`apps/browser-extension`)
- Manifest V3 extension tracking only explicitly authorized domains (e.g. `github.com`, `stackoverflow.com`, `developer.mozilla.org`, `facebook.com`, `youtube.com`).
- Counts active tab time **only** when the browser window is in the foreground and ignores incognito sessions by default.

### 4. Productivity, Developer Journey & Wrapped Analytics
- **Obsidian Ember** UI with Light, Dark, and System theme modes, `Ctrl+K` Command Palette, and interactive Recharts visualizations.
- **Daily Activity Timeline** unifying GitHub events, desktop segments, browser domains, journal entries, and focus sessions with search, date filtering, and pagination.
- **Developer Journey:** Projects & Milestones, Developer Journal, Focus Sessions (Pomodoro/deep work), Goals, and unlocked Achievements.
- **Monthly & Yearly Wrapped:** Immutable snapshot reports combining commits, top languages, productive hours, focus streaks, and personalized insights.

### 5. Security & Authentication
- Email/password authentication plus **GitHub OAuth** and **Google OAuth 2.0** (with `HttpOnly` CSRF state cookies and single-use exchange codes).
- **AES-256-GCM** encrypted GitHub tokens at rest, revocable `X-Device-Token` desktop credentials, rate limiting, and Helmet/HSTS hardening.
- Full data export (JSON) and account management in Settings.

---

## System Architecture

```mermaid
flowchart LR
    GH["GitHub REST / GraphQL\n& Webhooks (24/7)"] --> API["NestJS API\n(apps/api)"]
    EXT["Chrome / Edge Extension\n(apps/browser-extension)"] --> DESK["Electron Companion\n(apps/desktop)"]
    DESK -->|"X-Device-Token\nBatched Sync"| API
    WEB["Next.js Dashboard\n(apps/web)"] <-->|"JWT + HTTPS REST"| API
    API <--> DB[("MongoDB Atlas")]
```

---

## Monorepo Structure

```text
devtrack/
├── apps/
│   ├── web/                  # Next.js 15 App Router dashboard (Tailwind CSS, TanStack Query, Recharts)
│   ├── api/                  # NestJS 11 REST API + Mongoose + GitHub GraphQL/REST + OAuth 2.0
│   ├── desktop/              # Electron Windows companion (Win32 foreground/idle tracker + tray)
│   └── browser-extension/    # Chrome / Microsoft Edge Manifest V3 extension
├── packages/
│   ├── shared-types/         # Shared TypeScript interfaces & DTO contracts
│   ├── shared-utils/         # Date/timezone helpers, default schedules & classification rules
│   ├── validation/           # Shared Zod schemas
│   └── config/               # Shared TypeScript configurations
├── docs/                     # Architecture, database schema, API, desktop & deployment guides
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
├── SECURITY.md
└── render.yaml               # Render deployment blueprint for apps/api
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Web Frontend** | Next.js (App Router), React 19, TypeScript, Tailwind CSS v4, TanStack Query, React Hook Form, Zod, Recharts, Framer Motion, Lucide & Gravity UI Icons |
| **Backend API** | NestJS, TypeScript, MongoDB, Mongoose, JWT + Refresh Rotation, GitHub REST & GraphQL APIs, Google & GitHub OAuth 2.0, Helmet, Throttler |
| **Desktop Companion** | Electron, TypeScript, Windows Native APIs (foreground window & idle detection), Context Isolation + Preload IPC |
| **Browser Extension** | Manifest V3, TypeScript, Chrome/Edge `tabs` & `idle` APIs |
| **Infrastructure** | MongoDB Atlas, Vercel (`apps/web`), Render (`apps/api`), pnpm Workspaces |

---

## Quick Start

### Prerequisites
- **Node.js** `>= 20` (LTS 22 recommended)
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
- **Frontend (`apps/web/.env.local`):** Copy `apps/web/.env.example` to `apps/web/.env.local` (`NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1`).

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
```

### 4. Verify & Test
```bash
pnpm typecheck
pnpm test
pnpm build
```

---

## Documentation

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
