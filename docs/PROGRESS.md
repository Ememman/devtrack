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
- [x] **Prepare Phase 0 fixes as 3 separate commits**: Prepared 3 atomic branch/commit sets — `done`

---

## PHASE 1 — Security and Data Safety
- [x] **SEC-01**: Step-up re-auth for account deletion, API keys, and export via `X-Step-Up-Password`/`X-Step-Up-Totp` headers (URL query credentials rejected; OAuth-only accounts supported via 15-minute fresh-login window) — `done`
- [x] **SEC-03**: `/api/v1/health/metrics` fails closed in production when `METRICS_SECRET` and `CRON_SYNC_SECRET` are unset — `done`
- [x] **DATA-01**: `002-tracked-app-project-index.migration.ts` added with unit tests + live index inspection and backup instructions (not run on production) — `done`
- [x] **PRIV-02**: `DesktopTrackingService.ingestBatch()` requires explicit `trackingConsentAcceptedAt` + per-feature `optInDesktopTracking`/`optInBrowserExtension` (`true`); existing-user impact documented — `done`

---

## PHASE 2 — Tracking, Privacy and Hardening
- [x] **PROD-01**: Resolve `projectId` (explicit or workspace/domain/repo match) during `DesktopTrackingService.ingestBatch()`, pass into `classifyWithExplanation()`, and persist `projectId` on inserted segments + failing-first test — `done`
- [x] **PRIV-01**: Added `truncation` metadata (`returned`, `total`, `limit`, `truncated`) to JSON export and `X-Export-Truncated`/`X-Export-Returned`/`X-Export-Total`/`X-Export-Limit` + `Access-Control-Expose-Headers` to CSV export + failing-first tests — `done`
- [x] **SEC-02**: Added `Content-Security-Policy-Report-Only` header in `apps/web/next.config.ts` — `done`
- [x] **DESK-01**: Auto-pin first authenticated Chrome/Edge extension ID in `LocalBridgeServer` (`onExtensionPaired`), persisted via `saveCompanionConfig()`, with `bridge:reset-extension-ids` IPC + `Reset Pinned ID` button in companion UI + failing-first test — `done`
- [x] **Bridge Pairing-Secret Rotation**: Verified existing `bridge:rotate-secret` IPC/UI and added unit test confirming immediate invalidation of old secret (`401`) and acceptance of rotated secret (`200`) — `done`

---

## PHASE 3 — CI, Testing and Supply Chain
- [x] **CI-01**: Fail CI on critical vulnerabilities (`pnpm audit --prod --audit-level=critical` blocking; advisory `high` step kept) — `done` (flags real critical CVE `GHSA-qmhq-mh7j-xr7c` in `mongoose@8 -> mongodb@6.x`, surfaced for upgrade decision)
- [x] **Tests in CI**: Added `apps/web` Vitest component & 5-locale parity tests (`ui-and-i18n.spec.tsx`), `apps/api` migration runner tests (`migration-runner.spec.ts`), and `e2e-a11y` Playwright + axe job in `.github/workflows/ci.yml` — `done`
- [x] **Supply Chain**: Added grouped `.github/dependabot.yml`, SHA-pinned `.github/workflows/codeql.yml`, expanded secret pattern scan in `ci.yml`, and `minimumReleaseAge: 1440` in `pnpm-workspace.yaml` — `done`
- [x] **Web Performance Budgets**: Added `apps/web/scripts/check-budgets.mjs` (`pnpm --filter @devtrack/web budget`) enforcing shared/route/total gzipped JS budgets in CI — `done`

---

## PHASE 4 — Platform Upgrades (January)
- [ ] **Node 24 upgrade** (1 PR) — `pending`
- [ ] **Electron 44/45 upgrade** (1 PR) — `pending`
- [ ] **Next.js 16 upgrade** (1 PR, before Jan 31, 2027 15.x EOL) — `pending`

---

## PHASE 5 — Reliability
- [ ] **Durable job queue** with retries and dead-letter handling (cost/options comparison first) — `pending`
- [ ] **Structured logs, error tracking, and sync-failure alerts** — `pending`
- [ ] **OpenAPI spec** & reduce duplicate Zod/class-validator rules — `pending`
- [ ] **Tested database backup and restore procedure** — `pending`

---

## PHASE 6 — Advanced Security
- [ ] **GitHub permissions review & GitHub App migration proposal** — `pending`
- [ ] **Passkeys alongside TOTP** — `pending`
- [ ] **Windows code signing** (requires user certificates) — `pending`

---

## PHASE 7 — New Features (Design + Approval First, One by One)
- [ ] 1. VS Code extension (time per project, language, and branch) — `pending`
- [ ] 2. "Needs your attention" inbox (reviews, failing CI, stale PRs) — `pending`
- [ ] 3. Weekly recap — `pending`
- [ ] 4. CI and deployment metrics — `pending`
- [ ] 5. Calendar integration — `pending`
- [ ] 6. Opt-in AI summaries with preview of data sent — `pending`
