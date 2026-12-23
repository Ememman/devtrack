# DevTrack Hardening & Feature Roadmap Progress

Last updated: 2026-12-23

Status values: `done` | `not reproduced` | `blocked` | `deferred` | `pending`

---

## PHASE 0 — Immediate Fixes
- [x] **DATA-02**: Production data-loss assessment + distributed `SyncLock` (`compaction:global`) + 7-day soft-delete grace in `DataLifecycleService.compactAllUsers()` — `done`
- [x] **Wrapped 2026 Timezone Boundaries**: Timezone-aware yearly/monthly bounds, `snapshotLocked` timing, and local streak bucketing across `Asia/Manila`, `America/New_York`, and `Pacific/Auckland` — `done`
- [x] **Next.js December 2026 Security Patch**: Upgraded `next` from `15.5.29` to `15.5.31` (15.x LTS) and updated `pnpm-lock.yaml` — `done`

---

## PHASE 0.5 — Close Out Phase 0
- [x] **Soft-delete rollup idempotency**: Verified `DataLifecycleService.compactUserSegments()` excludes `softDeletedAt != null` on later runs; added regression test — `done`
- [x] **Soft-delete exclusion in Analytics & Wrapped**: Reproduced double-counting bug in `ProductivityService` (all 5 queries) and `WrappedService` (both segment queries) + `DesktopTrackingService.listSegments`; added `softDeletedAt: null` filter and tests — `done`
- [x] **Mandatory compaction lock + heartbeat renewal**: Made `SyncLockService` mandatory in `DataLifecycleService` and added 5-minute lease heartbeat renewal during long runs with cleanup in `finally` + tests — `done`
- [x] **Saved/locked UTC Wrapped audit & regeneration proposal**: Confirmed existing `MonthlyReport` / `YearlyReport` documents lack timezone metadata and were generated with UTC bounds; documented safe non-destructive regeneration proposal (no production data modified) — `done`
- [x] **DST transition tests**: Added tests for `America/New_York` spring-forward (March 2026, 23h day) and fall-back (November 2026, 25h day) in `wrapped.timezone-boundary.spec.ts` and `timezone-dst.spec.ts` — `done`
- [x] **Prepare Phase 0 fixes as 3 separate commits**: Prepared 3 atomic branch/commit sets (uncommitted/unpushed per repo rules) — `done`

---

## PHASE 1 — Security and Data Safety
- [x] **SEC-01**: Step-up re-auth for account deletion, API keys, and export via `X-Step-Up-Password`/`X-Step-Up-Totp` headers (URL query credentials rejected; OAuth-only accounts supported via 15-minute fresh-login window) — `done`
- [x] **SEC-03**: `/api/v1/health/metrics` fails closed in production when `METRICS_SECRET` and `CRON_SYNC_SECRET` are unset — `done`
- [x] **DATA-01**: `002-tracked-app-project-index.migration.ts` added with unit tests + live index inspection and backup instructions (not run on production) — `done`
- [x] **PRIV-02**: `DesktopTrackingService.ingestBatch()` now requires explicit `trackingConsentAcceptedAt` + per-feature `optInDesktopTracking`/`optInBrowserExtension` (`true`); existing-user impact documented — `done`

---

## PHASE 2 — Tracking, Privacy and Hardening
- [ ] **PROD-01**: Make per-project classification rules work on ingest — `pending`
- [ ] **PRIV-01**: Stream complete exports or clearly mark truncated ones — `pending`
- [ ] **SEC-02**: Add web CSP in `Content-Security-Policy-Report-Only` mode first — `pending`
- [ ] **DESK-01**: Pin paired extension ID with reset option — `pending`
- [ ] **Bridge Pairing-Secret Rotation**: Add rotation flow for loopback bridge secret — `pending`

---

## PHASE 3 — CI, Testing and Supply Chain
- [ ] **CI-01**: Fail CI on critical vulnerabilities — `pending`
- [ ] **Tests in CI**: Web component tests, migration tests, Playwright + axe in CI — `pending`
- [ ] **Supply Chain**: Dependabot, CodeQL, secret scanning, `pnpm` `minimumReleaseAge` — `pending`
- [ ] **Web Performance Budgets**: Add bundle/Web Vitals budgets for `apps/web` — `pending`

---

## PHASE 4 — Platform Upgrades (One PR per Upgrade)
- [x] **Node 24 LTS upgrade (PR 4A)**: Pinned `engines.node` to `24.x`, added `.nvmrc` (`24`), and updated `ci.yml` + `release-desktop.yml` to Node 24 LTS — `done`
- [x] **Electron 45 upgrade (PR 4B)**: Upgraded `electron` from `^35.0.0` to `^45.8.2`, pinned 64-bit `x64` Windows build targets (Electron 44+ dropped `ia32`), and added `dist:win` script matching `release-desktop.yml` — `done`
- [x] **Next.js 16 upgrade (PR 4C)**: Upgraded `next` from `^15.5.31` to `^16.5.3`, removed `--turbopack` flag (now default), replaced removed `next lint`, and verified production build + JS budgets — `done`

---

## PHASE 5 — Reliability
- [x] **Durable job queue**: Added MongoDB-backed `BackgroundJob` + `JobQueueService` (`JobQueuePort`) with exponential backoff + jitter retries, stale-lease recovery, and `dead_letter` handling + `requeueDeadLetter()` (**\$0/mo**, no paid Redis required) — `done`
- [x] **Structured logs, error tracking, and sync-failure alerts**: Verified structured JSON logs + `sentry.util.ts`; added `syncFailuresTotal`/`consecutiveSyncFailures`/`deadLetterJobsTotal` metrics + SSRF-safe `sendSyncFailureAlert` (`ALERT_WEBHOOK_URL`) — `done`
- [x] **OpenAPI spec & Zod deduplication**: Added `GET /api/v1/docs/openapi.json` (OpenAPI 3.1.0) and `ZodValidationPipe` for validating directly against `@devtrack/validation` schemas — `done`
- [x] **Tested database backup & restore procedure**: Added `scripts/db-backup-restore-drill.mjs` (tested with `--dry-run`, production-DB safety guard) and cost/options comparison in `docs/RUNBOOKS.md` — `done`

---

## PHASE 6 — Advanced Security
- [x] **GitHub permissions review & GitHub App migration proposal**: Audited broad `repo` OAuth scope (`auth.service.ts:399`) and wrote least-privilege read-only GitHub App migration plan in `docs/GITHUB-APP-MIGRATION.md` — `done`
- [x] **Passkeys (WebAuthn) alongside TOTP**: Added `PasskeyCredential` schema, native P-256/RSA cryptographic WebAuthn verification (`passkey.util.ts`), `PasskeyService`/`PasskeyController` with IDOR + step-up protection, crypto & authz tests, Obsidian Ember `PasskeysCard` UI in Settings, and all 5 locales — `done`
- [ ] **Windows code signing**: Release workflow scaffold ready in `.github/workflows/release-desktop.yml`; awaiting user's certificate choice (`CSC_LINK` / `CSC_KEY_PASSWORD` `.pfx` vs Azure Trusted Signing) — `blocked`

---

## PHASE 7 — New Features (Design + Approval First, One by One)
- [ ] 1. VS Code extension (time per project, language, and branch) — `pending`
- [ ] 2. "Needs your attention" inbox (reviews, failing CI, stale PRs) — `pending`
- [ ] 3. Weekly recap — `pending`
- [ ] 4. CI and deployment metrics — `pending`
- [ ] 5. Calendar integration — `pending`
- [ ] 6. Opt-in AI summaries with preview of data sent — `pending`
