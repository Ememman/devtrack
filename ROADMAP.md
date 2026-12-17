# DevTrack — Prioritized Remediation Roadmap

**Ordering Formula:** `Priority Score = (Risk Reduction × Product Value) / Effort`  
**Effort Weights:** `S = 1` (< 0.5 day), `M = 2` (1–2 days), `L = 4` (3+ days)  
**Status:** Proposed — awaiting approval before any source code changes are made.

---

## Phase 1 — Fail-Closed Security, Privacy Enforcement & Index Safety (Highest ROI)
*Target: 1–2 days · All `S` quick wins addressing High-severity risks.*

| Order | Finding ID | Deliverable | Risk × Value | Effort |
| :---: | :--- | :--- | :---: | :---: |
| 1 | **GH-01** | Fail closed on `POST /webhooks/github` in production when `GITHUB_WEBHOOK_SECRET` is unset | High × High | **S** |
| 2 | **SEC-01** | Protect `GET /api/v1/health/metrics` with timing-safe `X-Metrics-Secret` / `CRON_SYNC_SECRET` | High × High | **S** |
| 3 | **PRIV-01** | Enforce `optInDesktopTracking` & `optInBrowserExtension` server-side in `DesktopTrackingService.ingestBatch` | High × High | **S** |
| 4 | **DATA-01** | Add `MigrationRunner` migration to drop legacy 3-field `trackedapplications` unique index in Atlas | High × High | **S** |
| 5 | **DATA-02** | Guard `DataLifecycleService.compactAllUsers()` with `SyncLock` + `softDeleteGraceDays: 7` + external cron trigger | Med × High | **S** |
| 6 | **CI-02** | Make `pnpm audit --prod --audit-level=critical` a blocking CI step | Med × Med | **S** |

---

## Phase 2 — Step-Up Re-Auth, Web CSP & Complete Classification Wiring
*Target: 3–4 days · Hardens account takeover resistance and finishes end-to-end feature wiring.*

| Order | Finding ID | Deliverable | Risk × Value | Effort |
| :---: | :--- | :--- | :---: | :---: |
| 7 | **PROD-01** | Wire `classifyWithExplanation` (with per-project overrides) directly into `ingestBatch` | Med × High | **S** |
| 8 | **PROD-02** | Add "Active Share Links" drawer in Wrapped UI (`listWrappedShareLinks` + `revokeWrappedShareLink`) | Low × High | **S** |
| 9 | **PROD-03** | Add `"Why?"` classification explanation popover on `TimeSegmentsEditor` rows | Low × High | **S** |
| 10 | **SEC-02** | Enforce `authService.verifyStepUp` (password or TOTP) on `DELETE /settings/account`, `POST/DELETE /settings/api-keys`, and `GET /settings/export` | High × High | **M** |
| 11 | **SEC-03** | Add `Content-Security-Policy` header / nonce middleware in `apps/web` | Med × High | **M** |
| 12 | **PRIV-02** | Add `truncated` / `totalCounts` metadata to JSON export and streaming/cursor CSV export for `>5,000` rows | Med × Med | **M** |

---

## Phase 3 — Test Automation, Observability & Frontend Polish
*Target: 4–5 days · Locks in quality regressions and optimizes remaining heavy routes.*

| Order | Finding ID | Deliverable | Risk × Value | Effort |
| :---: | :--- | :--- | :---: | :---: |
| 13 | **OBS-01** | Forward Web Vitals budget breaches to Sentry (when DSN configured) and document Render log drain setup | Med × Med | **S** |
| 14 | **PERF-02** | Memoize `ActivityHeatmap` cells and replace per-cell tooltips with a single shared floating tooltip | Low × Med | **S** |
| 15 | **DATA-03** | Return `overlapWarning` hint when creating overlapping manual time segments | Low × Med | **S** |
| 16 | **CI-01** | Add Vitest + Testing Library suite to `apps/web` and wire Playwright + `@axe-core/playwright` into CI | Med × High | **M** |
| 17 | **PERF-01** | Code-split `/settings` (`240 kB` → `<195 kB`) into lazy-loaded section cards | Low × Med | **M** |
| 18 | **GH-02** | Track per-repository `lastSyncedAt` and surface partial-sync progress in UI | Med × Med | **M** |

---

## Phase 4 — Distribution, Store Publishing & Legal Launch Readiness
*Target: 1 week · Required before distributing DevTrack publicly to third-party users.*

| Order | Finding ID | Deliverable | Risk × Value | Effort |
| :---: | :--- | :--- | :---: | :---: |
| 19 | **DESK-01** | Add one-click Chrome/Edge extension ID auto-pinning during local bridge pairing | Med × Med | **M** |
| 20 | **DESK-03** | Add Chrome Web Store / Edge Add-ons icon assets and listing metadata under `apps/browser-extension/assets/` | Low × Med | **S** |
| 21 | **PRIV-03** | Legal counsel sign-off on `PRIVACY-POLICY.md` & `TERMS-OF-SERVICE.md`, then publish `/privacy-policy` and `/terms` routes | Low × Med | **S** |
| 22 | **DESK-02** | Provision Windows EV/OV code-signing certificate (or Azure Trusted Signing) in GitHub Secrets for signed `electron-updater` releases | Med × High | **L** |
