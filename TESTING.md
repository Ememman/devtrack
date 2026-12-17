# DevTrack Testing & CI Guide (`TESTING.md`)

## 1. Quick Commands
| Command | Scope |
| --- | --- |
| `pnpm typecheck` | TypeScript strict check across all 8 workspace packages |
| `pnpm test` | Runs all Vitest suites across `apps/api` and `apps/desktop` |
| `pnpm --filter @devtrack/api test` | API unit, security, contract, `fast-check` property, and load/soak tests |
| `pnpm --filter @devtrack/desktop test` | Electron bridge, IPC Zod, privacy filter, offline queue, and chaos tests |
| `pnpm --filter @devtrack/web dlx playwright test` | Playwright E2E smoke tests (`e2e/smoke.spec.ts`) |
| `E2E_RUN_FULL=1 pnpm --filter @devtrack/web dlx playwright test` | Full lifecycle E2E (`register -> settings -> activity -> privacy`) |

---

## 2. Test Architecture
- **Security & Authz Matrix** (`apps/api/src/common/security/authz-matrix.spec.ts`): Cross-user IDOR checks, OAuth unverified-email takeover prevention, last-login-method unlink guard, PAT scopes/expiry/rate limits, Mongo `$`-operator sanitization, and server-side privacy filtering.
- **Time Engine & Property Tests** (`apps/api/src/productivity/time-engine.spec.ts`, `timezone-dst.spec.ts`): Sweep-line overlap resolution, 23h/25h DST, `+05:30`/`+05:45`/`Australia/Lord_Howe`, Focus Score v1 golden fixtures, and `fast-check` invariants (split/merge duration conservation, non-overlap, undo idempotency).
- **Load & Soak** (`apps/api/src/productivity/load-soak.spec.ts`): 2,500 overlapping segments across 30 days + 500 midnight-spanning clips.
- **GitHub Resilience** (`apps/api/src/github/github-resilience.spec.ts`): Mocked `304` ETags, `401` (`needsReauth`), `403` primary limits, `429` + `Retry-After` recovery, per-user budget, bot/co-author parsing, and `SyncLock` renewal.
- **Desktop Bridge, IPC & Chaos** (`apps/desktop/src/main/local-bridge.spec.ts`, `ipc-schemas.spec.ts`, `offline-chaos.spec.ts`): Loopback `Host`/Origin/Extension-ID pinning, rate limits, corrupt `queue.json` recovery, FIFO cap, backoff ceiling, and clock-skew storms.
- **Observability & Migrations** (`apps/api/src/common/observability/observability.spec.ts`): PII/secret log scrubbing, `/health/ready` 503 check, dry-run compaction, and `MigrationRunner` `up`/`down` idempotency.

---

## 3. CI Pipeline & Supply Chain
- **`.github/workflows/ci.yml`** (SHA-pinned actions): `pnpm install --frozen-lockfile` → `build:packages` → `typecheck` → `test` → build API/Desktop/Extension → secret-pattern scan → `sbom-licenses.json` generation → `pnpm audit --prod --audit-level=high`.
- **`.github/workflows/release-desktop.yml`**: Triggered on `v*` tags; builds Windows installers and publishes `SHA256SUMS.txt` provenance checksums alongside every release asset.
- **Note on Dependabot / CodeQL**: Intentionally omitted on this private GitHub Free repository (CodeQL SARIF upload requires paid GHAS on private repos, and ungrouped Dependabot major bumps previously drifted `pnpm-lock.yaml`). Re-enable Renovate (with `groupNonMajor`) or CodeQL if the repository becomes public or upgrades to GHAS.
