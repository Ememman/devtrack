# DevTrack System Architecture

## Overview

DevTrack is structured as a **pnpm workspaces monorepo** uniting four applications and four shared packages so TypeScript types, Zod validation schemas, utilities, and compiler configs stay in sync without duplicating logic.

```
devtrack/
├── apps/
│   ├── web/                  # Next.js App Router dashboard (TypeScript, Tailwind, shadcn/ui, TanStack Query)
│   ├── api/                  # NestJS REST API & background job orchestrator (MongoDB/Mongoose, Redis/BullMQ)
│   ├── desktop/              # Electron Windows desktop companion (Phase 4)
│   └── browser-extension/    # Chrome / Edge Manifest V3 extension (Phase 5)
├── packages/
│   ├── shared-types/         # Shared TypeScript interfaces & domain contracts
│   ├── shared-utils/         # Date, duration, and working-schedule utilities
│   ├── validation/           # Shared Zod schemas (auth, future DTO/form schemas)
│   └── config/               # Shared base/NestJS/Next.js tsconfig presets
└── docs/                     # Architecture, schema, API, integration, and roadmap documentation
```

## Component Responsibilities

### 1. Next.js Web Dashboard (`apps/web`)
- Primary user interface for authentication, developer dashboard, GitHub analytics, desktop productivity analytics, focus sessions, journal, projects, goals, achievements, Monthly/Yearly Wrapped, and settings.
- Uses App Router with `(auth)` and `(protected)` route groups, feature-scoped `_common/` and `_components/` directories, TanStack Query for server state, React Hook Form + Zod for forms, and a dark-first UI design system.
- Communicates exclusively with `apps/api` over REST; never stores GitHub OAuth secrets or raw external tokens.

### 2. NestJS Backend API (`apps/api`)
- Central source of truth for authentication, user isolation, GitHub synchronization (24/7), desktop & browser activity ingestion, productivity classification, analytics aggregation, and Wrapped snapshot generation.
- Modular NestJS architecture with strict DTO validation (`class-validator`), environment validation on boot, global exception filtering, uniform response envelopes, and JWT access/refresh session management.
- Orchestrates asynchronous background jobs via Redis + BullMQ in Phase 2+.

### 3. Electron Desktop Companion (`apps/desktop` — Phase 4)
- Independent Windows desktop process that continues operating even when the browser or DevTrack web dashboard is closed.
- Detects foreground active windows, computer idle periods (default 5 minutes), lock/sleep/wake transitions, and enforces the user's configured working schedule (default `Asia/Manila`: Mon 08:00–17:00, Tue–Fri 09:00–18:00, Sat–Sun disabled).
- Batches mutually exclusive activity segments and syncs them with `apps/api`.
- Uses `contextIsolation: true`, disabled `nodeIntegration` in the renderer, and an explicit preload bridge.

### 4. Browser Extension (`apps/browser-extension` — Phase 5)
- Chrome & Edge Manifest V3 extension tracking active hostnames (e.g., `facebook.com`, `github.com`, `stackoverflow.com`) strictly when the tab is active and the browser window is in the foreground.
- Coordinates with `apps/desktop` (or authenticated `apps/api`) to avoid double-counting generic browser time alongside website time.

### 5. MongoDB (`MongoDB Atlas`)
- Primary persistent store for all user accounts, sessions, GitHub entities, desktop/browser activity segments, productivity reports, developer journey records, and immutable Monthly/Yearly Wrapped snapshots.
- All timestamps are persisted in **UTC**; daily/monthly/yearly reporting boundaries default to **`Asia/Manila`** (configurable per user).

## System Communication Flows

1. **Web Dashboard ↔ API**: `Next.js → NestJS REST API (/api/v1) → MongoDB` (Bearer JWT access tokens + refresh token rotation).
2. **Desktop Companion → API** (Phase 4): `Electron Main Process → NestJS REST API → MongoDB` (device-scoped tokens, batched idempotent segments).
3. **Browser Extension → Desktop / API** (Phase 5): `Manifest V3 Service Worker → Electron Companion (local IPC/bridge) or NestJS API → MongoDB`.
4. **GitHub → API** (Phase 2): `GitHub Webhooks + Scheduled Sync (24/7) → NestJS Webhook/Sync Handler → BullMQ → MongoDB`.

## Non-Negotiable Architectural Rules

- **Schedule Separation**: Working schedules apply *only* to desktop and browser monitoring. GitHub tracking runs 24/7 regardless of day, hour, or whether Electron is running.
- **No Fake Data**: Never fabricate statistics, activity segments, or fake desktop statuses. Tracking status only shows `Tracking Active` when confirmed by the desktop companion.
- **Privacy First**: Never capture keystrokes, typed text, screenshots, screen recordings, passwords, private messages, or source code contents.
