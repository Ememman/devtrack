# DevTrack Development Roadmap & Checklist

## Phase 1 — Project Foundation
- [x] Initialize pnpm workspaces monorepo (`apps/*`, `packages/*`)
- [x] Create shared packages (`@devtrack/config`, `@devtrack/shared-types`, `@devtrack/shared-utils`, `@devtrack/validation`)
- [x] Create project documentation (`docs/*`, `README.md`, `.env.example`)
- [x] Scaffold NestJS backend (`apps/api`) with MongoDB Atlas/Mongoose, env validation, health endpoint, and modular structure
- [x] Implement JWT authentication (`register`, `login`, `refresh`, `logout`, `me`) and `users` / `sessions` / `userpreferences` schemas
- [x] Scaffold Next.js frontend (`apps/web`) matching feature-colocated App Router architecture
- [x] Verify live MongoDB Atlas connection (`database.status === "connected"`)

## Phase 2 — GitHub Integration
- [x] Encrypted GitHub token storage (`AES-256-GCM`) & account connect/disconnect
- [x] Profile, repository, language, commit, issue, PR, review, and release synchronization
- [x] Historical backfill with rate-limit handling & idempotent upserts
- [x] HMAC-SHA256 verified GitHub webhook endpoint (`POST /api/v1/webhooks/github`) running 24/7
- [x] Synchronization logs (`synclogs`)

## Phase 3 — GitHub Analytics
- [x] Contribution heatmap (`ActivityHeatmap`)
- [x] Repositories list & detail pages (`/repositories`, `/repositories/[id]`)
- [x] Commits, Pull Requests, Issues, and Technology analytics pages
- [x] Unified Activity Timeline (`/activity`)

## Phase 4 — Electron Desktop Companion
- [x] Secure Electron main/preload/renderer architecture (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`)
- [x] Real Windows foreground window detection via Win32 APIs (VS Code + workspace name, Spotify, Discord, Chrome, Edge, etc.)
- [x] Separate Spotify background audio tracking (never penalized as distraction)
- [x] Idle detection (`powerMonitor.getSystemIdleTime()`, default 5m) + lock/sleep/wake handlers
- [x] Working schedule enforcement (`Asia/Manila`: Mon 08:00–17:00, Tue–Fri 09:00–18:00, Sat–Sun disabled)
- [x] Batched idempotent sync via `X-Device-Token` & local browser bridge (`127.0.0.1:47891`)

## Phase 5 — Browser Extension
- [x] Chrome & Microsoft Edge Manifest V3 TypeScript extension (`apps/browser-extension`)
- [x] Active foreground tab hostname tracking (`facebook.com`, `github.com`, `stackoverflow.com`, MDN, custom domains)
- [x] Privacy guarantees: minimal permissions, no incognito tracking, no page content collection
- [x] Coordination with Electron companion bridge to prevent double-counting

## Phase 6 — Productivity Analytics
- [x] Daily/Weekly/Monthly productivity & distraction calculations (excluding idle & unclassified)
- [x] Application usage & application switching analytics with Recharts visualizations (`/productivity`)
- [x] Interactive Focus Sessions timer (default 50m/10m) & history (`/focus-sessions`)

## Phase 7 — Developer Journey Features
- [x] Developer Journal CRUD, search, and category filters (`/journal`)
- [x] Projects & Milestones CRUD with automatic progress tracking (`/projects`)
- [x] Technology tracking (`/technologies`), Goals (`/goals`), and data-driven Achievements (`/achievements`)

## Phase 8 — Monthly Wrapped
- [x] Monthly historical snapshot generation & locking (`monthlyreports`)
- [x] Interactive Framer Motion storytelling UI, month selector, and PDF export (`/wrapped/monthly`)

## Phase 9 — Yearly Wrapped
- [x] Annual historical snapshot generation & locking (`yearlyreports`)
- [x] Developer identity, evidence-backed milestones, YoY comparisons, and privacy-safe shareable view (`/wrapped/yearly`)

## Phase 10 — Verification & Settings
- [x] Settings page with GitHub connect/sync, Device registration/revocation, Schedule controls, Classification rules, Data export, and Privacy controls (`/settings`)
- [x] TypeScript 6 clean configs across all workspaces, Vitest unit tests (9/9 passing), and full monorepo builds
