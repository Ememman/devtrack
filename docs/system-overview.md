# DevTrack — Complete System Overview

**Personal Developer Journey, 24/7 GitHub Activity & Desktop Productivity Tracking Platform**

- **Live Web Dashboard (Vercel):** `https://devtrack-dun-gamma.vercel.app`
- **Live Backend API (Render):** `https://devtrack-vqsz.onrender.com` (`GET /` status · `GET /api/v1/health` · `GET /api/v1/health/ping`)
- **Repository:** `https://github.com/Ememman/devtrack`
- **License:** MIT

---

## 1. System Architecture

DevTrack is a **pnpm workspaces TypeScript monorepo** composed of **4 connected applications** and **4 shared internal packages**:

```mermaid
flowchart LR
    GH["GitHub REST + GraphQL\n& Webhooks (24/7)"] --> API["NestJS REST API\n(apps/api)"]
    EXT["Chrome / Edge Extension\n(apps/browser-extension)"] -->|"Local Bridge\n127.0.0.1:47891"| DESK["Electron Companion\n(apps/desktop)"]
    DESK -->|"X-Device-Token\nBatched Activity Sync"| API
    WEB["Next.js Web Dashboard\n(apps/web)"] <-->|"JWT + HTTPS REST"| API
    WEB -.->|"Focus Timer Bridge\n127.0.0.1:47891/focus-timer"| DESK
    API <--> DB[("MongoDB Atlas")]
```

| Application / Package | Workspace Name | Responsibility |
| --- | --- | --- |
| `apps/web` | `@devtrack/web` | Next.js 15 App Router dashboard, analytics, Wrapped stories, Developer Journey, Settings |
| `apps/api` | `@devtrack/api` | NestJS 11 REST API, OAuth 2.0, JWT sessions, 24/7 GitHub sync, productivity engine, Wrapped snapshots |
| `apps/desktop` | `@devtrack/desktop` | Electron Windows companion: Win32 foreground window & idle tracking, schedule enforcement, local bridge, always-on-top focus widget, Windows `.exe` packaging |
| `apps/browser-extension` | `@devtrack/browser-extension` | Chrome & Microsoft Edge Manifest V3 extension for authorized active-tab domain tracking |
| `packages/shared-types` | `@devtrack/shared-types` | Shared TypeScript interfaces, DTOs, Wrapped/activity/GitHub contracts |
| `packages/shared-utils` | `@devtrack/shared-utils` | Duration formatters, default `Asia/Manila` schedule, default classification rules |
| `packages/validation` | `@devtrack/validation` | Shared `zod` schemas for auth and API inputs |
| `packages/config` | `@devtrack/config` | Shared `tsconfig` presets (`base`, `nestjs`, `nextjs`) |

---

## 2. Complete Monorepo Folder Structure

```text
devtrack/
├── .github/
│   └── workflows/
│       ├── deployments.yml           # Registers Production (Vercel) & Production (Render API) GitHub Deployments
│       └── keep-alive.yml            # 10-minute cron ping to /api/v1/health/ping to keep Render warm
├── apps/
│   ├── api/                          # NestJS 11 Backend API
│   │   ├── src/
│   │   │   ├── auth/                 # Email/password, JWT + refresh rotation, Google & GitHub OAuth 2.0, guards
│   │   │   ├── common/               # AES-256-GCM crypto util, global exception filter, response interceptor
│   │   │   ├── config/               # Typed env validation (class-validator) & database config
│   │   │   ├── database/             # Mongoose Atlas connection module
│   │   │   ├── desktop-tracking/     # Device registration, X-Device-Token auth, batched segment ingestion, schedule & rules
│   │   │   ├── github/               # 24/7 REST + GraphQL sync, multi-year contributions, webhooks, repos/commits/PRs/issues
│   │   │   ├── health/               # GET /api/v1/health & lightweight GET /api/v1/health/ping
│   │   │   ├── journey/              # Projects, milestones, journal entries, technologies, goals, achievements
│   │   │   ├── notifications/        # Deduplicated user notifications + auto-cleanup
│   │   │   ├── productivity/         # Daily/weekly/monthly stats, apps, distractions, paginated timeline, focus sessions
│   │   │   ├── schemas/              # Mongoose schemas (user, session, preferences, github, desktop, productivity, journey, wrapped)
│   │   │   ├── settings/             # Profile/avatar updates, preferences, JSON data export
│   │   │   ├── users/                # User accounts & OAuth user linking
│   │   │   └── wrapped/              # Monthly & Yearly Wrapped snapshot generator + insights
│   │   └── test/                     # Vitest setup & unit test suites
│   ├── web/                          # Next.js 15 App Router Frontend
│   │   └── src/
│   │       ├── app/
│   │       │   ├── (auth)/           # /login, /register, /oauth/callback (with ambient layout & API pre-warm)
│   │       │   ├── (protected)/      # 17 authenticated workspace pages (see Section 4)
│   │       │   ├── globals.css       # Obsidian Ember design tokens (Light & Dark)
│   │       │   ├── icon.svg          # 3D sculpted DevTrack favicon
│   │       │   ├── layout.tsx        # Root layout + no-flash theme init script
│   │       │   └── not-found.tsx     # Custom 404 page
│   │       ├── components/
│   │       │   ├── shared/           # AppHeader, AppSidebar, ActivityHeatmap, CommandPalette, DatePicker, DevTrackLogo,
│   │       │   │                     # FloatingFocusOverlay, NotificationsDropdown (overlay), OAuthButtons, PageHeader,
│   │       │   │                     # PaginationBar, ThemeToggle, TrackingStatusIndicator, UserMenuDropdown,
│   │       │   │                     # WrappedIllustration3D, WrappedStoryView
│   │       │   └── ui/               # AnimatedSelect, Badge, Button, Card, FloatingInput, HoverTooltip, Input, Label
│   │       ├── constants/            # Navigation tree & route metadata
│   │       ├── guards/               # AuthGuard route protection
│   │       ├── hooks/                # useAuth
│   │       ├── lib/                  # api-client (auto refresh), local Multiavatar SVG generator, cn utility
│   │       ├── providers/            # AppProviders, AuthProvider, ThemeProvider, ToastProvider, FocusTimerProvider
│   │       ├── services/             # devtrack.service.ts typed REST client
│   │       └── store/                # auth-storage token persistence
│   ├── desktop/                      # Electron Windows Companion
│   │   └── src/
│   │       ├── main/                 # index.ts (main window, always-on-top focus overlay, login auto-start),
│   │       │                         # tracker-engine.ts (polling, batching, HTTP bridge on :47891),
│   │       │                         # windows-tracker.ts (Win32 foreground window detector), schedule.ts
│   │       ├── preload/              # Secure contextBridge IPC API
│   │       └── renderer/             # Obsidian Ember desktop companion control UI
│   └── browser-extension/            # Chrome & Edge Manifest V3 Extension
│       ├── manifest.json             # Minimal MV3 permissions (tabs, idle, storage, alarms)
│       └── src/                      # background.ts (active tab domain reporter), popup.ts, popup.html
├── packages/
│   ├── config/
│   ├── shared-types/
│   ├── shared-utils/
│   └── validation/
├── docs/
│   ├── architecture.md
│   ├── database-schema.md
│   ├── api-documentation.md
│   ├── github-integration.md
│   ├── desktop-tracking.md
│   ├── deployment.md
│   ├── development-roadmap.md
│   └── system-overview.md            # This document
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE                           # MIT License
├── SECURITY.md
├── README.md
├── render.yaml                       # Render backend blueprint
├── .env.example
├── package.json
└── pnpm-workspace.yaml
```

---

## 3. Tech Stack & Installed Packages

### Frontend (`apps/web`)
- **Core:** `next@^15.2.3` (App Router + Turbopack dev), `react@^19.0.0`, `react-dom@^19.0.0`, `typescript@^5.7.3`
- **Styling & UI:** `tailwindcss@^4.0.9`, `@tailwindcss/postcss@^4.0.9`, `class-variance-authority@^0.7.1`, `clsx@^2.1.1`, `tailwind-merge@^3.0.2`, `@radix-ui/react-label@^2.1.2`, `@radix-ui/react-slot@^1.1.2`
- **Animations & Visuals:** `framer-motion@^12.4.7`, `recharts@^2.15.1`, `react-loading-skeleton@^3.5.0`, `@multiavatar/multiavatar@^1.0.7`
- **Icons:** `@gravity-ui/icons@^2.24.1`, `lucide-react@^0.475.0`
- **Data & Forms:** `@tanstack/react-query@^5.66.0`, `react-hook-form@^7.54.2`, `@hookform/resolvers@^4.1.3`, `zod@^3.24.2`

### Backend (`apps/api`)
- **Core:** `@nestjs/core@^11.0.12`, `@nestjs/common@^11.0.12`, `@nestjs/platform-express@^11.0.12`, `@nestjs/config@^4.0.2`, `typescript@^5.7.3`, `rxjs@^7.8.2`
- **Database:** `mongoose@^8.12.1`, `@nestjs/mongoose@^11.0.2` (MongoDB Atlas)
- **Authentication & Security:** `@nestjs/jwt@^11.0.0`, `@nestjs/passport@^11.0.5`, `passport@^0.7.0`, `passport-jwt@^4.0.1`, `bcryptjs@^2.4.3`, `helmet@^8.1.0`, `cookie-parser@^1.4.7`, `@nestjs/throttler@^6.4.0`
- **Validation:** `class-validator@^0.14.1`, `class-transformer@^0.5.1`
- **Build & Testing:** `@nestjs/cli@^11.0.5`, `@swc/core@^1.11.5`, `unplugin-swc@^1.5.5`, `vitest@^3.0.9`

### Desktop Companion (`apps/desktop`)
- **Core:** `electron@^35.0.0`, `typescript@^5.7.3`, `@types/node@^22.13.10`
- **Packaging:** `electron-builder` (NSIS Windows installer + Portable `.exe`) via `pnpm --filter @devtrack/desktop package:win`

### Browser Extension (`apps/browser-extension`)
- **Core:** Chrome/Edge Manifest V3, `typescript@^5.7.3`, `@types/chrome@^0.0.308`

### Monorepo & Infrastructure
- **Package Manager:** `pnpm@10.34.9` (Workspaces)
- **Hosting:** **Vercel** (`apps/web`), **Render** (`apps/api`), **MongoDB Atlas** (Database)
- **CI/CD:** GitHub Actions (`deployments.yml`, `keep-alive.yml`)

---

## 4. Complete Features & Functionalities

### A. Authentication & Security
- **Email/Password Registration & Sign In** with `FloatingInput` (Google-style notched labels), `Eye`/`EyeOff` password toggle, and a live 4-bar **Password Strength Meter** on Register.
- **Google OAuth 2.0 & GitHub OAuth 2.0** using `HttpOnly`, `SameSite=Lax`, `Secure` CSRF `state` cookies and single-use 60-second exchange codes (`POST /api/v1/auth/oauth/exchange`) so tokens never appear in browser URLs.
- **JWT Access Tokens (`15m`) + Rotating Refresh Tokens (`7d`)** stored hashed in MongoDB.
- **AES-256-GCM** encrypted GitHub access tokens at rest (never exposed to frontend or renderer).
- **Revocable Per-Device Tokens (`X-Device-Token`)** for the Electron desktop companion.
- **API Hardening:** `trust proxy`, `helmet` with HSTS, `CORS_ORIGINS` allow-list, global `ValidationPipe` (`whitelist` + `forbidNonWhitelisted`), `@nestjs/throttler` rate limiting, and raw-body HMAC-SHA256 GitHub webhook verification.

### B. Web Dashboard & Shell (`apps/web`)
- **Obsidian Ember Design System:** Full `Light`, `Dark`, and `System` theme switching synced with `colorScheme` and persisted locally + in user account.
- **Viewport-Locked Shell:** Permanently pinned sticky `AppHeader`, collapsible tree-branch `AppSidebar` with Quick Actions (`Focus` & `Sync GH`), mobile drawer, and full mobile/tablet/desktop responsiveness.
- **Command Palette (`Ctrl+K`):** Instant fuzzy navigation across all pages.
- **Notifications Overlay Modal:** Portal-rendered modal with `All` / `Unread` filters, click-to-inspect detail view, `Mark all read`, backend deduplication, and automatic MongoDB duplicate cleanup.
- **Global ToastBar (`useToast`):** Glassmorphic stacking notifications (`success`, `error`, `warning`, `info`) with hover-pausing auto-dismiss progress bars.
- **Global Persistent Focus Timer (`FocusTimerProvider`):**
  - Survives navigation across all DevTrack pages and page reloads (`localStorage`).
  - Bottom-right `FloatingFocusOverlay` pill when away from `/focus-sessions`.
  - One-click **Pop Out Over Apps** (`documentPictureInPicture`) floating window above other websites and desktop apps.
  - Bridges live state to Electron's native always-on-top Windows widget.

### C. All 17 Protected Pages
| Group | Route | Key Functionality |
| --- | --- | --- |
| **Overview** | `/dashboard` | Bento layout: 3-metric hero strip, 6am–6pm hourly timeline bar, summary donut, 3-column Categories/Apps/Projects breakdown, official 5-tier GitHub-colored multi-year `ActivityHeatmap` (year pills + click-to-inspect day drawer with locked private contributions), Insights & Goals |
| | `/activity` | Unified chronological `Daily Activity Timeline` (GitHub, desktop, browser, journal, focus) with search, `DatePicker`, source filter pills, and `PaginationBar` |
| | `/productivity` | Daily/weekly/monthly productive vs distraction vs idle charts, app usage breakdown, distraction analytics |
| **GitHub (24/7)** | `/repositories` | Searchable, paginated public & private repositories with language, visibility, stars, forks, size, and detail drilldown |
| | `/repositories/[id]` | Repository detail view with recent commits, pull requests, and issues |
| | `/commits` | 14-day commit velocity bar chart + searchable, paginated commit history across all repos |
| | `/pull-requests` | Searchable, paginated PR list distinguishing opened, reviewed, merged, and closed PRs |
| | `/issues` | Searchable, paginated issue tracker distinguishing created, assigned, and closed issues |
| | `/technologies` | Automatically detected languages & frameworks distribution across repositories |
| **Developer Journey** | `/projects` | KPI strip, status filter tabs, color-coded project cards, interactive milestone checklist (`Enter`-to-add), progress bars |
| | `/journal` | KPI strip, entry composer with live word count, categories, tomorrow's goals, clickable tag filters, edit/delete |
| | `/focus-sessions` | KPI strip, presets (`Pomodoro 25/5`, `Deep Work 50/10`, `Sprint 90/15`), circular SVG countdown ring, `Pop Out Over Apps` PiP, session history |
| | `/goals` | KPI strip, manual & auto-GitHub-backed goals, search/status filters, `-1`/`+1` progress steppers, animated progress bars |
| | `/achievements` | Milestone progress hero bar, `All`/`Unlocked`/`Locked` filters, verified badges with per-badge progress bars |
| **Wrapped & System** | `/wrapped/monthly` | 6-slide animated monthly developer story (progress bars, Play/Pause/Replay, keyboard nav, 3D vector illustrations, user avatar, `TrendingUp`/`TrendingDown`/`ChartNoAxesCombined` growth badges, real public & private top repos, vertical Journey Timeline, Developer Persona, PDF export) |
| | `/wrapped/yearly` | Same unified 6-slide animated experience for annual developer stories with year stepper & force refresh |
| | `/settings` | Quick-jump section bar, Profile & local `Multiavatar` / photo upload, Appearance, GitHub PAT connect/sync/disconnect, Device registration + one-click `Copy Token`, Desktop Working Schedule (`EmberSwitch` toggles, 24h visual timeline bars, weekly hours summary, Idle Threshold slider/presets), searchable/filterable App & Website Classifications, JSON Data Export & Clear History |

### D. 24/7 GitHub Tracking (`apps/api/src/github`)
- Operates **24/7 independently** of working hours or desktop companion status.
- Full paginated sync of public & private **Repositories**, **Commits**, **Issues**, **Pull Requests**, **Reviews**, **Releases**, and **Multi-Year GraphQL `contributionCalendar`** (from GitHub join year to current year, including private counts).
- Privacy-aware daily contribution inspector (`GET /api/v1/github/contributions/day`).
- 30-minute scheduled background fallback sync, real-time webhook handler, manual sync button, and per-user in-flight sync lock (`activeSyncs`) to prevent duplicate runs.

### E. Electron Windows Companion (`apps/desktop`)
- Real **Win32 foreground window detection** (`windows-tracker.ts`) — never counts background processes as active usage.
- Tracks **VS Code** (extracts workspace name from window title without reading code), **Spotify** (separates background playback), **Discord**, browsers, terminals, and custom apps.
- Automatic **Working Schedule** enforcement (default `Asia/Manila`: Mon 08:00–17:00, Tue–Fri 09:00–18:00, Sat–Sun disabled) + manual Pause/Resume.
- OS **Idle Detection** (`powerMonitor.getSystemIdleTime()`, default 5 minutes) + Sleep / Wake / Lock / Unlock handling.
- Local HTTP bridge (`127.0.0.1:47891`) coordinating with the Chrome/Edge extension (prevents double-counting Chrome + domain) and displaying the native **Always-On-Top Focus Timer Widget**.
- Standalone Windows `.exe` installer & portable build (`pnpm --filter @devtrack/desktop package:win`) with automatic **Start on Windows Login** (`openAtLogin: true`).

### F. Chrome & Edge Browser Extension (`apps/browser-extension`)
- Manifest V3 extension using minimal permissions (`tabs`, `idle`, `storage`, `alarms`).
- Reports only **explicitly authorized hostnames** (`facebook.com`, `github.com`, `stackoverflow.com`, `developer.mozilla.org`, `youtube.com`, plus user-configured domains) when the tab is active and browser is focused.
- Ignores incognito sessions and never reads page contents, messages, or passwords.

---

## 5. MongoDB Database Collections (`apps/api/src/schemas`)

| Schema File | Collections |
| --- | --- |
| `user.schema.ts` | `users` |
| `session.schema.ts` | `sessions` (hashed refresh tokens, user agent, IP) |
| `user-preference.schema.ts` | `userpreferences` (theme, timezone, privacy settings) |
| `github.schemas.ts` | `githubaccounts`, `repositories`, `commits`, `issues`, `pullrequests`, `reviews`, `releases`, `synclogs` |
| `desktop.schemas.ts` | `desktopdevices`, `workingschedules`, `classificationrules`, `activitysegments` |
| `productivity.schemas.ts` | `focussessions`, `notifications` |
| `journey.schemas.ts` | `projects`, `milestones`, `journalentries`, `technologies`, `goals` |
| `wrapped.schemas.ts` | `monthlyreports`, `yearlyreports` |

---

## 6. Optional Future Enhancements (Checklist to Review)

Everything from the core DevTrack Master Specification is implemented and working. Below are optional enhancements you may consider adding next if you want to take it even further:

- [ ] **Electron System Tray (Minimize to Tray):** Keep the Electron companion running silently in the Windows notification area tray when the main window is closed, with a right-click tray menu (*Open*, *Pause/Resume*, *Sync Now*, *Quit*).
- [ ] **Redis + BullMQ Job Queue:** Currently scheduled GitHub sync and webhook processing run in-process on NestJS; adding Redis + BullMQ is useful if you later scale to multiple API instances or many concurrent users.
- [ ] **GitHub Webhook Auto-Registration UI:** One-click button in Settings to register DevTrack's webhook URL on selected GitHub repositories automatically.
- [ ] **Optional VS Code Extension:** A lightweight companion VS Code extension to report exact multi-root workspace names and active language telemetry without ever reading source code.
- [ ] **Shareable Public Wrapped Card / Image Export:** Export a 1080×1920 PNG summary card (in addition to `Export PDF`) for sharing Monthly/Yearly Wrapped on LinkedIn or X (with an explicit privacy toggle to hide private repo names when sharing publicly).
- [ ] **UptimeRobot / External 5-Min Ping (or Render Starter):** Eliminates occasional GitHub Actions cron drift on Render's free tier.
- [ ] **GitHub Release Pipeline for Desktop `.exe`:** A GitHub Actions Windows runner workflow that automatically builds and attaches `DevTrack Companion Setup.exe` to a GitHub Release whenever you push a `v*` tag.
