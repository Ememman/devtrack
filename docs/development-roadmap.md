# DevTrack Development Roadmap & Checklist

Track phase-by-phase progress. Each phase must be functional and verified before starting the next.

## Phase 1 — Project Foundation
- [x] Initialize pnpm workspaces monorepo (`apps/*`, `packages/*`)
- [x] Create shared packages (`@devtrack/config`, `@devtrack/shared-types`, `@devtrack/shared-utils`, `@devtrack/validation`)
- [x] Create project documentation (`docs/*`, `README.md`, `.env.example`)
- [ ] Scaffold NestJS backend (`apps/api`) with MongoDB/Mongoose, env validation, health endpoint, and modular structure
- [ ] Implement JWT authentication (`register`, `login`, `refresh`, `logout`, `me`) and `users` / `sessions` / `userpreferences` schemas
- [ ] Scaffold Next.js frontend (`apps/web`) matching feature-colocated App Router architecture with shadcn/ui, Tailwind, TanStack Query, React Hook Form + Zod
- [ ] Configure Next.js ↔ NestJS API communication and auth flows (login, register, protected dashboard)
- [ ] Build initial dark-first dashboard layout with sidebar, header, persistent `TrackingStatusIndicator`, and empty-state overview cards
- [ ] Verify typechecks, unit tests, builds, and live API ↔ Web communication

## Phase 2 — GitHub Integration
- [ ] GitHub OAuth & encrypted token storage
- [ ] Profile & repository synchronization
- [ ] Historical backfill (commits, issues, PRs, reviews, releases)
- [ ] Webhook handler with HMAC verification & BullMQ background jobs
- [ ] Synchronization logs & rate-limit handling

## Phase 3 — GitHub Analytics
- [ ] Contribution heatmap
- [ ] Repository analytics & detail views
- [ ] Commit, PR, issue, and technology analytics
- [ ] Unified activity timeline

## Phase 4 — Electron Desktop Companion
- [ ] Secure Electron main/preload/renderer setup
- [ ] Windows foreground window & executable detection (VS Code, Spotify, Discord, browsers)
- [ ] Idle detection & lock/sleep/wake handling
- [ ] Working schedule enforcement (`Asia/Manila`) & manual pause/resume
- [ ] Batched idempotent activity segment sync

## Phase 5 — Browser Extension
- [ ] Chrome/Edge Manifest V3 TypeScript extension
- [ ] Active foreground tab hostname tracking (`facebook.com`, dev docs, custom rules)
- [ ] Coordination with Electron companion to prevent double-counting

## Phase 6 — Productivity Analytics
- [ ] Productivity & distraction calculations
- [ ] Application switching analytics
- [ ] Daily timelines, weekly reports, and Focus Sessions

## Phase 7 — Developer Journey Features
- [ ] Developer Journal
- [ ] Projects & milestones
- [ ] Technology tracking, Goals, and Achievements

## Phase 8 — Monthly Wrapped
- [ ] Monthly snapshot aggregation & comparison
- [ ] Interactive storytelling UI & PDF/image export

## Phase 9 — Yearly Wrapped
- [ ] Annual snapshot aggregation & year-over-year comparison
- [ ] Developer identity, milestones timeline, and privacy-safe shareable cards

## Phase 10 — Optimization & Deployment
- [ ] Comprehensive unit, integration, and E2E test suites
- [ ] Indexing, performance optimization, security review, and production deployment
