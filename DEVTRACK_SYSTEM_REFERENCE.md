# DevTrack — Complete System Reference

> **Personal Developer Journey, 24/7 GitHub Activity, IDE Telemetry & Desktop Productivity Analytics Platform**

This document is a comprehensive technical and functional reference covering **all features, core business logic, module functionalities, data models, security mechanisms, and the full technology stack** of the DevTrack monorepo.

---

## 1. High-Level Architecture & Monorepo Map

DevTrack is a **TypeScript pnpm workspaces monorepo** uniting **5 applications** and **4 shared internal packages** around a privacy-first, opt-in telemetry architecture.

```mermaid
flowchart LR
    subgraph Clients["Native & Web Clients"]
        WEB["Next.js 16 Web App\n(apps/web)"]
        DESK["Electron 45 Windows Companion\n(apps/desktop)"]
        EXT["Chrome / Edge MV3 Extension\n(apps/browser-extension)"]
        VSC["VS Code Extension\n(apps/vscode-extension)"]
    end

    subgraph External["External Integrations"]
        GH["GitHub REST / GraphQL\n& HMAC Webhooks (24/7)"]
        OAUTH["Google & GitHub\nOAuth 2.0"]
        ICS["Read-Only .ics\nCalendar Feeds"]
    end

    EXT -->|"127.0.0.1:47891\nPinned ID + Secret"| DESK
    DESK -->|"X-Device-Token\nBatched Offline Queue"| API["NestJS 11 REST API\n(apps/api)"]
    VSC -->|"dt_pat_* (write:ide)\nOffline FIFO Buffer"| API
    WEB <-->|"Memory JWT + HttpOnly Refresh\nHTTPS REST /api/v1"| API
    GH <--> API
    OAUTH <--> API
    ICS --> API
    API <--> DB[("MongoDB Atlas\n(Mongoose 9)")]
```

### Monorepo Structure

| Path | Package Name | Purpose |
| --- | --- | --- |
| `apps/web` | `@devtrack/web` | Next.js 16 App Router frontend (public landing pages, auth flows, 26 protected dashboard/analytics routes) |
| `apps/api` | `@devtrack/api` | NestJS 11 REST API, Mongoose 9 persistence, GitHub/OAuth/Calendar/AI/Telemetry engines, OpenAPI 3.1 |
| `apps/desktop` | `@devtrack/desktop` | Electron 45 Windows companion (Win32 foreground/idle tracker, local privacy filter, offline queue, tray & Focus overlay) |
| `apps/browser-extension` | `@devtrack/browser-extension` | Chrome & Microsoft Edge Manifest V3 allow-list domain tracker |
| `apps/vscode-extension` | `@devtrack/vscode-extension` | Strictly opt-in VS Code coding-rhythm tracker (workspace basename, language, Git branch) |
| `packages/shared-types` | `@devtrack/shared-types` | End-to-end TypeScript interfaces, DTOs, and domain contracts |
| `packages/shared-utils` | `@devtrack/shared-utils` | Timezone/date helpers, default working schedules, and shared utilities |
| `packages/validation` | `@devtrack/validation` | Shared Zod v4 runtime validation schemas (`auth`, `bridge`, `ide-telemetry`) |
| `packages/config` | `@devtrack/config` | Shared TypeScript compiler configs (`base`, `nestjs`, `nextjs`) |

---

## 2. Complete Feature Catalog

### 2.1 Web Application (`apps/web`) — 37 Routes

#### Public Landing & Marketing Pages
- **`/` (Home):** Full-viewport interactive hero (`MovingSquaresGrid`, `TextReveal`, `ShimmerText`), 4-page deep-dive bento, typewriter interactive tutorial demo (`InteractiveWorkflowDemo`), narrative CTA, monochrome-to-color infinite tech marquee, sticky-scroll pillar showcase, click-to-flip crosshair feature cards, and volumetric `SpotlightFinale`.
- **`/workflow`:** Asymmetric split hero with live `devtrack.pipeline` card, interactive 4-stage explorer (`Capture → Protect → Correlate → Reflect`), live interactive walkthrough sandbox, 4-beat daily cadence strip, and scroll-driven `ScrollStage` animations.
- **`/features`:** Editorial split showcase with sliding active rail & live visual canvas, filterable capability index (`All`, `GitHub & CI`, `Focus & Time`, `Journey`, `Wrapped & AI`) with dissolve cards.
- **`/privacy-architecture`:** Interactive Privacy Simulator (live local redaction toggles + SHA-256 AI JSON payload inspector), Opt-In Stored vs. Strictly Never Collected matrix, and 4-column security strip.
- **`/ecosystem`:** Architecture topology bar (`4 Clients → 4 Packages → NestJS 11 API → MongoDB Atlas`), interactive 4-client window explorer (`Web`, `Desktop`, `Browser MV3`, `VS Code`), shared workspace packages strip, interactive 14-item Tech Stack wall with role callouts, and 3-column infrastructure strip.
- **`/privacy-policy` & `/terms`:** Legal documentation pages.
- **`/share/wrapped/[token]`:** Public, optionally repo-masked read-only Wrapped share view.

#### Authentication Routes
- **`/login`:** Email/password login, Google & GitHub OAuth 2.0, TOTP 2FA / Passkey support.
- **`/register`:** Account registration with live password-strength meter (length, mixed case, number, symbol) and Terms/Privacy consent gate.
- **`/oauth/callback`:** Single-use OAuth exchange code completion.

#### Protected Dashboard & Workspace Routes (`(protected)/*`)
1. **`/dashboard`:** Command center with `Comfortable`/`Compact` density switcher, collapsible Setup Health Checklist, Attention Inbox widget, Foundation Overview (Daily/Weekly/Monthly period selector, Focus Score, KPIs, timeline & summary charts, quick Focus & GitHub sync triggers).
2. **`/activity`:** Unified searchable, date-filtered, paginated daily timeline combining GitHub events, desktop segments, browser domains, focus sessions, and journal entries.
3. **`/productivity`:** Focus Score trends, productive vs. neutral vs. distracting time breakdowns, per-app and per-domain analytics, and time correction tools (split/merge/undo).
4. **`/inbox`:** Attention Inbox triaging failing CI runs, pending PR reviews, stale PRs, and actionable GitHub items.
5. **`/ci-metrics`:** CI/CD and DORA engineering metrics (pass rate, deploy frequency, lead time, MTTR, workflow run history).
6. **`/calendar`:** Read-only `.ics` calendar feed management, meeting load vs. deep work blocks (`>= 90m` focus windows), and fragmentation analytics.
7. **`/repositories` & `/repositories/[id]`:** Personal & collaborator repository explorer with per-repo activity, language breakdown, commits, PRs, and issues.
8. **`/commits`:** Searchable, paginated commit history across tracked repositories.
9. **`/pull-requests`:** Pull request lifecycle, review status, merge velocity, and filtering.
10. **`/issues`:** Issue tracker synchronized from GitHub.
11. **`/technologies`:** Language and technology stack breakdown across GitHub repositories and IDE telemetry.
12. **`/projects`:** Project grouping (linking repositories, workspaces, tech stacks, and milestones).
13. **`/journal`:** Daily engineering journal entries linked to dates and work activity.
14. **`/standup`:** One-click auto-standup digest generator summarizing recent commits, PRs, focus time, and journal notes.
15. **`/focus-sessions`:** Pomodoro & deep work timer with synchronized in-app overlay, Document Picture-in-Picture (PiP), and Electron companion timer sync.
16. **`/goals`:** Working-schedule-aware developer goals and streak tracking.
17. **`/achievements`:** Milestone and uncapped multiplier achievement tracking.
18. **`/wrapped/weekly`:** Timezone-aware Weekly Recap with week-over-week (WoW) deltas and Markdown export.
19. **`/wrapped/monthly` & `/wrapped/yearly`:** Spotify Wrapped-style animated story decks (`wrapped-story-view.tsx`), 1080×1920 PNG export cards, and masked public share link generation.
20. **`/ai-summaries`:** Opt-in AI summary generator with SHA-256 preview lock, optional repository name masking, and `$0` deterministic local synthesis fallback.
21. **`/snippets`:** Personal code snippet library.
22. **`/toolbox`:** Offline developer utilities (formatting, encoding, hashing, conversions).
23. **`/privacy`:** Privacy Center — sensor opt-in controls, local redaction settings, device & extension management, data compaction dry-run, JSON/CSV formula-safe export, and full data wipe.
24. **`/settings`:** Tabbed workspace settings (`Account`, `Integrations`, `Security` — Passkeys, TOTP 2FA, PAT API keys `dt_pat_*`, active sessions, `Tracking` — working schedules & classification rules, `Privacy`).

#### Cross-Cutting Web UX Capabilities
- **Obsidian Ember Design System:** Dual Light & Dark themes (`system`, `light`, `dark`) with unified outlined-to-filled 3D tactile buttons (`@layer components` `.dt-btn-*`) and hover icon contrast inheritance.
- **Internationalization (`i18n`):** 5 languages with 100% key parity (`en`, `fil`, `zh-Hans`, `ja`, `ko`).
- **Command Palette (`Ctrl+K`):** Instant keyboard navigation across routes and actions.
- **Keyboard Shortcuts Modal (`?`)**, **In-App Notifications Modal**, **Toast Notifications**, and **WCAG 2.1 AA** accessibility (`prefers-reduced-motion`, semantic ARIA, keyboard focus rings).

---

### 2.2 Backend API (`apps/api`) — 20 NestJS Modules

| Module | Responsibilities |
| --- | --- |
| `auth` | Email/password auth, Google & GitHub OAuth 2.0, JWT access + rotating `HttpOnly` refresh cookies, CSRF protection, WebAuthn Passkeys, TOTP 2FA, scoped PATs (`dt_pat_*`) |
| `users` | User profiles, avatars, account lifecycle, preferences |
| `settings` | User preferences, tracking schedules, classification packs, formula-safe CSV & JSON data export |
| `github` | 24/7 REST & GraphQL sync, HMAC-SHA256 webhooks, multi-year contribution calendar, Attention Inbox, CI/DORA metrics, engineering metrics, TTL `SyncLock` concurrency control |
| `desktop-tracking` | Device token provisioning/revocation (`X-Device-Token`), batched desktop & browser segment ingestion, classification engine, server-side re-sanitization |
| `ide-telemetry` | Opt-in VS Code heartbeat ingestion (`write:ide` PAT), per-project/language/branch rollups, strict user-scoped queries |
| `productivity` | Overlap-free DST-safe `TimeEngine`, Focus Score calculation, daily activity timeline, manual time correction (split/merge/undo), data lifecycle compaction & cascade deletion |
| `calendar` | Read-only `.ics` feed fetching/parsing, busy block storage, meeting load & deep-work (`>= 90m`) fragmentation metrics |
| `journey` | Projects, milestones, journal entries, auto-standup digests, focus sessions, goals, achievements, snippets |
| `wrapped` | Weekly recap computation, immutable Monthly & Yearly Wrapped snapshot generation, tokenized masked sharing |
| `ai-summaries` | Preview-locked SHA-256 aggregate payload builder, repo masking, opt-in AI & local deterministic summary synthesis |
| `notifications` | In-app notification feed, read/unread state, system & sync alerts |
| `audit` | Immutable security and sensitive-action audit logging |
| `jobs` | Durable MongoDB-backed background job queue with retries and worker polling |
| `health` | Liveness/readiness probes, database status, operational health metrics |
| `docs` | Programmatic OpenAPI 3.1 specification builder and interactive API docs endpoint |
| `database` | Mongoose 9 connection management and versioned up/down migration runner (`001`, `002`) |
| `config` | Environment variable validation (`env.validation.ts`) and typed DB configuration |
| `common` | Global exception filter, response/logging interceptors, Zod validation pipe, AES-256-GCM keyring crypto, NoSQL injection sanitizer, log scrubber, metrics registry, Sentry & sync alerting |
| `schemas` | 16 Mongoose schema definition files (see Section 4) |

---

### 2.3 Native Companion Clients

#### Windows Desktop Companion (`apps/desktop` — Electron 45)
- **Win32 Foreground & Idle Tracker (`windows-tracker.ts`, `tracker-engine.ts`):** Detects active foreground applications and OS idle/lock/sleep states (configurable 5-minute idle threshold; idle time is never misattributed as productive or distracting).
- **Schedule Engine (`schedule.ts`):** Automatic working-hours enforcement (default `Asia/Manila`: Mon 8:00–17:00, Tue–Fri 9:00–18:00, weekends off) + global `Ctrl+Shift+P` instant privacy pause.
- **Local Privacy Filter (`privacy-filter.ts`):** Drops password managers, banking apps, and sensitive window titles (Slack, Discord, Teams, email) on-device before any bytes leave the machine.
- **Offline Queue & Chaos Resilience (`offline-queue.ts`):** Disk-backed v1 FIFO queue for offline operation with retry backoff and poison-message quarantine.
- **Local Loopback Bridge (`local-bridge.ts`):** Local HTTP bridge on `127.0.0.1:47891` with pinned browser extension ID and rotatable shared secret to coordinate browser vs. desktop focus and eliminate double-counting.
- **Secret Store (`secret-store.ts`) & IPC Validation (`ipc-schemas.ts`):** Uses Windows DPAPI (`safeStorage`) with strict `contextIsolation` and Zod-validated preload IPC channels.
- **Packaging:** NSIS installer + Portable x64 Windows build via `electron-builder`, GitHub Releases publishing.

#### Chrome & Edge Browser Extension (`apps/browser-extension` — Manifest V3)
- **Strict Allow-List Tracking (`background.ts`, `popup.ts`):** Only measures active tab duration for domains explicitly allowed by the user.
- **Foreground & Privacy Enforcement:** Counts time only when the browser window is active/focused, skips incognito windows completely, and requires zero page-content or browsing-history permissions.
- **Desktop Coordination:** Pushes domain heartbeats to the local Electron bridge (`127.0.0.1:47891`).

#### VS Code Extension (`apps/vscode-extension`)
- **Opt-In Coding Rhythm (`extension.ts`, `telemetry-core.ts`):** Captures active coding intervals tagged with workspace folder basename (never full paths), `languageId`, and optional Git branch. Never reads source code, file names, or keystrokes.
- **Security & Offline Buffer:** Authenticates via scoped `dt_pat_*` (`write:ide`) stored in VS Code's OS SecretStorage keychain; buffers up to 500 heartbeats in an offline FIFO queue with manual sync and pause/resume commands.

---

## 3. Core Business Logic & Algorithms

### 3.1 Overlap-Free DST-Safe Time Engine (`apps/api/src/productivity/time-engine.ts`)
- Merges overlapping desktop, browser, and focus intervals so total tracked time can never exceed elapsed wall-clock time.
- Splits segments cleanly across midnight boundaries in the user's configured IANA timezone, handling Daylight Saving Time (DST) transitions deterministically.
- Computes **Focus Score (0–100)** from productive ratio, sustained deep-work blocks, context-switching frequency, and distraction ratio.
- Supports manual time corrections (split, merge, reclassify, and undo).

### 3.2 Two-Layer Classification & Privacy Pipeline
1. **On-Device Redaction:** Desktop companion drops sensitive processes and strips chat/email titles locally; VS Code strips absolute filesystem paths down to workspace folder basename; Browser extension ignores non-allow-listed domains and incognito windows.
2. **Server-Side Re-Sanitization (`server-privacy.util.ts`):** Every ingested payload is re-sanitized on the API before persistence so a compromised or outdated client cannot store disallowed metadata.
3. **Rule-Based Classification (`classification-engine.util.ts`):** Classifies apps and domains into `productive`, `neutral`, `distracting`, `idle`, or `background` (e.g., background Spotify playback is not penalized as a distraction), supporting user-customized rules and per-project classification packs.

### 3.3 24/7 GitHub Ingestion, Concurrency & Engineering Metrics
- **Multi-Source Sync (`github.service.ts`):** Combines historical backfill, real-time **HMAC-SHA256** verified webhooks, durable background job sync, and manual sync triggers—filtering strictly to personal and collaborator repositories.
- **Distributed Locking (`sync-lock.service.ts`):** MongoDB TTL-indexed `SyncLock` documents prevent duplicate concurrent syncs for the same user/scope.
- **Attention Inbox (`attention-inbox.util.ts`):** Prioritizes actionable engineering items (failing CI checks, requested PR reviews, stale open PRs).
- **CI/DORA & Engineering Metrics (`ci-metrics.util.ts`, `engineering-metrics.util.ts`):** Computes workflow pass rate, deployment frequency, change lead time, and Mean Time to Recovery (MTTR).

### 3.4 Calendar `.ics` Parsing & Deep Work Analytics
- **ICS Parser (`ics-parser.util.ts`):** Parses read-only `.ics` feeds into busy blocks while stripping attendee emails, descriptions, and meeting links.
- **Fragmentation Metrics (`calendar-metrics.util.ts`):** Calculates meeting load vs. uninterrupted `>= 90-minute` deep-work windows within the user's working schedule.

### 3.5 Opt-In AI Summaries with SHA-256 Preview Lock
- **Transparent Payload Preview (`ai-summaries.service.ts`, `ai-summary.util.ts`):** Builds a strictly aggregate JSON payload (commits, PR counts, focus hours, top languages/repos — zero source code or commit messages), optionally masks repository names (`repo-1`, `repo-2`), and computes a **SHA-256 hash** of the exact JSON preview.
- **Hash Verification:** Generation requires matching the preview hash so the user knows the exact bytes sent; supports `$0` deterministic local synthesis when no external AI provider is enabled.

### 3.6 Security, Cryptography & Data Governance
- **Authentication:** Short-lived memory-only JWT access tokens + rotating `HttpOnly` refresh cookies, double-submit CSRF protection, WebAuthn Passkeys, and TOTP 2FA step-up.
- **Encryption at Rest (`common/crypto.util.ts`):** Versioned `kid`-tagged **AES-256-GCM** envelopes for sensitive tokens (GitHub OAuth tokens, TOTP secrets) enabling zero-downtime lazy key rotation.
- **Input & Query Hardening:** Global Zod v4 validation pipes, MongoDB NoSQL operator sanitization middleware (`mongo-sanitize.middleware.ts`), Helmet/HSTS headers, and NestJS Throttler rate limiting.
- **Exports & Lifecycle (`csv.util.ts`, `data-lifecycle.service.ts`):** Formula-injection-safe CSV/JSON exports, dry-run data compaction, and full cascade account/data deletion.
- **Observability:** Correlation-ID request logging with PII/secret log scrubbing (`log-scrubber.util.ts`), Prometheus-style metrics registry (`metrics.registry.ts`), Sentry integration (`sentry.util.ts`), and sync failure alerts (`sync-alert.util.ts`).

---

## 4. Database Schema Inventory (`apps/api/src/schemas/`)

MongoDB Atlas accessed via **Mongoose 9** with compound indexes, TTL indexes, and versioned migrations (`001-ensure-indexes-and-defaults`, `002-tracked-app-project-index`):

| Schema File | Entities / Collections |
| --- | --- |
| `user.schema.ts` | User accounts, OAuth links, encrypted tokens, TOTP 2FA state |
| `user-preference.schema.ts` | Timezone, working schedule, theme/locale, opt-in sensor consent flags, classification rules |
| `session.schema.ts` | Refresh token sessions with rotation metadata and revocation |
| `passkey.schema.ts` | WebAuthn Passkey credentials and counters |
| `api-key.schema.ts` | Scoped Personal Access Tokens (`dt_pat_*`, hashed at rest, scope bitmask e.g. `write:ide`) |
| `github.schemas.ts` | Repositories, Commits, Pull Requests, Issues, Releases, Contribution Calendar, CI Workflow Runs |
| `desktop.schemas.ts` | Registered desktop devices (`X-Device-Token`), foreground app segments, browser domain segments |
| `ide-telemetry.schema.ts` | Opt-in VS Code workspace/language/branch activity segments |
| `calendar.schemas.ts` | Read-only `.ics` feed subscriptions and sanitized busy blocks |
| `productivity.schemas.ts` | Daily rollups, Focus Scores, time corrections / overrides |
| `journey.schemas.ts` | Projects, Milestones, Journal entries, Focus Sessions, Goals, Achievements, Code Snippets |
| `wrapped.schemas.ts` | Immutable Monthly & Yearly Wrapped snapshots and tokenized public share links |
| `ai-summary.schema.ts` | SHA-256 verified AI summary records and scopes |
| `background-job.schema.ts` | Durable background job queue entries, attempts, and error logs |
| `sync-lock.schema.ts` | TTL-indexed distributed sync locks |
| `audit-log.schema.ts` | Security and account-action audit trail |

---

## 5. Complete Tech Stack

### Core Runtime & Monorepo
- **Language:** TypeScript `^5.8.2` (strict mode across all apps & packages)
- **Runtime:** Node.js `24.x` LTS
- **Package Manager:** `pnpm@10.34.9` (pnpm workspaces)
- **Validation:** Zod `^4.6.7`

### Frontend (`apps/web`)
- **Framework:** Next.js `^16.5.3` (App Router) + React `^19.0.0`
- **Styling:** Tailwind CSS `^4.0.9` (`@tailwindcss/postcss`), `class-variance-authority`, `clsx`, `tailwind-merge`
- **Animations & UI:** Framer Motion `^15.0.3`, Radix UI (`@radix-ui/react-label`, `@radix-ui/react-slot`), `react-loading-skeleton`
- **Data Fetching & Forms:** TanStack React Query `^5.108.9`, React Hook Form `^7.94.0`, `@hookform/resolvers`
- **Charts & Icons:** Recharts `^2.15.1`, Lucide React `^0.475.0`, Gravity UI Icons `^2.24.1`, `@multiavatar/multiavatar`
- **Budget Enforcement:** Custom First-Load JS budget check script (`scripts/check-budgets.mjs`)

### Backend (`apps/api`)
- **Framework:** NestJS `^11.0.12` (`@nestjs/common`, `@nestjs/core`, `@nestjs/config`, `@nestjs/platform-express`)
- **Database:** MongoDB Atlas + Mongoose `^9.13.0` (`@nestjs/mongoose`)
- **Auth & Security:** `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`, `bcryptjs`, `cookie-parser`, `helmet`, `@nestjs/throttler`
- **Validation & Serialization:** Zod `^4.6.7`, `class-validator`, `class-transformer`, `reflect-metadata`, `rxjs`
- **Compiler / Build:** `@nestjs/cli`, `@swc/core`, `unplugin-swc`

### Desktop & Extensions
- **Desktop Companion (`apps/desktop`):** Electron `^45.8.2`, Win32 native foreground/idle APIs, Windows DPAPI `safeStorage`, `electron-builder` (NSIS + Portable x64)
- **Browser Extension (`apps/browser-extension`):** Chrome / Edge Manifest V3, `@types/chrome`
- **IDE Extension (`apps/vscode-extension`):** VS Code Extension API (`^1.95.0`), SecretStorage keychain

### Testing, CI/CD & Hosting
- **Testing:** Vitest `^3.1.1` (unit & integration tests across API, Web, Desktop, VS Code extension) + `fast-check` `^5.0.0` (property-based testing)
- **CI/CD (`.github/workflows/`):**
  - `ci.yml` — typecheck, build, unit/property tests, audit gates
  - `codeql.yml` — GitHub CodeQL static security analysis
  - `deployments.yml` & `promote-dev-to-main.yml` — deployment & release promotion pipelines
  - `release-desktop.yml` — automated Windows Electron build & GitHub Release publishing
  - `dependabot-auto-merge.yml` & `keep-alive.yml` — dependency hygiene & API keep-alive
- **Hosting:** Vercel (`apps/web`), Render (`apps/api` via `render.yaml`), MongoDB Atlas (database)
