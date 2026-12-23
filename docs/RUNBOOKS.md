# DevTrack Production Runbooks & Alerting (`RUNBOOKS.md`)

## 1. Health Probes, Metrics & Proposed Alert Rules
- **Liveness**: `GET /api/v1/health` (always returns process uptime, DB status, sync freshness).
- **Readiness**: `GET /api/v1/health/ready` (returns `200` when MongoDB `admin().ping()` succeeds; `503` otherwise).
- **Operational Metrics**: `GET /api/v1/health/metrics` (non-PII counters: `httpRequestsTotal`, `httpErrors5xxTotal`, `authFailuresTotal`, `githubRateLimitHitsTotal`, `avgSyncDurationMs`, `databaseLatencyMs`, `memoryRssMb`, `syncStale`).

| Alert | Condition | Severity | Action |
| --- | --- | --- | --- |
| **API Down / Not Ready** | `GET /api/v1/health/ready` returns `503` or timeout for >2 consecutive checks (2 min) | P1 | Check Render logs + MongoDB Atlas Network Access / cluster status |
| **GitHub Sync Stale** | `syncStale === true` (>120 min since last sync) | P2 | Check `CRON_SYNC_SECRET` job, GitHub API status, and `needsReauth` flag |
| **Elevated 5xx Errors** | `httpErrors5xxTotal` increases by >5 in 5 min | P1 | Inspect Sentry events by `request_id` + Render structured JSON logs |
| **Auth Failure Spike** | `authFailuresTotal` >20 in 5 min | P2 | Inspect `auditlogs` for credential stuffing; verify throttler & IP |
| **High Memory (Render Free 512MB)** | `memoryRssMb > 420` | P2 | Restart Render service; verify pagination caps & bounded batch sizes |

---

## 2. Incident Response Runbook
1. **Triage**: Check `GET /api/v1/health/ready` and `GET /api/v1/health/metrics`.
2. **Correlate**: Grab `X-Request-Id` from browser DevTools Network tab (all web calls emit `web-<uuid>`) and search Render logs / Sentry by `requestId`.
3. **Contain**: If abuse or token leak is suspected, call `POST /api/v1/auth/logout-all`, revoke affected PATs (`DELETE /api/v1/settings/api-keys/:id`), or rotate `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` on Render.
4. **Recover & Postmortem**: Verify `/health/ready` returns `200`, confirm GitHub sync succeeds, and document root cause.

---

## 3. Secret & Keyring Rotation Runbook
- **`ENCRYPTION_KEY` (Zero-Downtime Keyring)**:
  1. Generate a new 32-byte hex key (`openssl rand -hex 32`).
  2. Set `ENCRYPTION_KEY_PREVIOUS="k1:<old-key>"`, `ENCRYPTION_KEY="<new-key>"`, `ENCRYPTION_KEY_ID="k2"` on Render.
  3. Deploy. Secrets lazily re-encrypt on next read.
- **`CRON_SYNC_SECRET`**: Rotate in Render Env Vars, then update `X-Cron-Secret` header in `cron-job.org` / UptimeRobot.
- **`JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`**: Rotating immediately invalidates all active web sessions (users sign in again).

---

## 4. External Cron Failure & Render Cold-Start Runbook
1. Render Free tier sleeps after 15m idle and takes ~20–40s to cold start.
2. Configure `cron-job.org` with a **60s timeout** and **1 retry after 30s** targeting `POST https://devtrack-vqsz.onrender.com/api/v1/github/cron/sync-all`.
3. If `POST /github/cron/sync-all` returns `401`, verify `CRON_SYNC_SECRET` matches `X-Cron-Secret`.
4. If sync stays stuck >10m, inspect `synclocks` collection in MongoDB Atlas (TTL auto-expires stale leases after 10m).

---

## 5. MongoDB Atlas Backup Policy & Tested Restore Drill
- **Backup Policy (Free-Tier M0 Compatible)**:
  - Weekly logical snapshot via `mongodump --uri="$MONGODB_URI" --archive=devtrack-YYYY-MM-DD.gz --gzip` stored in encrypted offline storage (or upgrade to Atlas M10+ for automated continuous cloud backups).
  - User self-service JSON/CSV export available anytime via `GET /api/v1/settings/export`.
- **Quarterly Restore Drill (Automated Script)**:
  1. Dry-run preview (zero side effects):
     `node scripts/db-backup-restore-drill.mjs --dry-run`
  2. Logical backup:
     `MONGODB_URI="$MONGODB_URI" node scripts/db-backup-restore-drill.mjs --backup --out=./backups/devtrack.gz`
  3. Isolated staging restore drill (script refuses any target DB name not containing `drill`, `staging`, or `test`):
     `STAGING_MONGODB_URI="$STAGING_URI" node scripts/db-backup-restore-drill.mjs --restore-drill --archive=./backups/devtrack.gz --target-db=devtrack_restore_drill`
  4. Verify collection counts, point local API at `devtrack_restore_drill`, confirm `GET /api/v1/health/ready`, then drop `devtrack_restore_drill`.

---

## 7. Reliability Service Options & Cost Comparison (Free-Tier First)

| Capability | Chosen Default (\$0/mo) | Paid / Managed Alternative | When to Upgrade |
| --- | --- | --- | --- |
| **Durable Job Queue** | MongoDB `BackgroundJob` collection (`JobQueueService` behind `JobQueuePort`) — **\$0/mo** on Atlas M0 | BullMQ + Upstash Redis (free tier 10k cmds/day, then ~\$10/mo) | When job volume exceeds ~500 jobs/hour or sub-second scheduling is needed |
| **Error Tracking** | Zero-dep Sentry envelope client (`sentry.util.ts`) + Sentry Developer Free (**\$0/mo**, 5k errors/mo) | Sentry Team (\$26/mo) or self-hosted GlitchTip | If monthly error volume exceeds 5k events or multi-seat triage is needed |
| **Sync-Failure Alerts** | `ALERT_WEBHOOK_URL` (`sync-alert.util.ts`) to Discord/Slack + `/health/metrics` — **\$0/mo** | PagerDuty / Opsgenie (~\$21/user/mo) | When multi-person on-call rotation is required |
| **Database Backups** | `scripts/db-backup-restore-drill.mjs` (`mongodump`/`mongorestore`) — **\$0/mo** on Atlas M0 | MongoDB Atlas M10+ Continuous Cloud Backup (~\$57/mo+) | When RPO < 24h point-in-time recovery is required |

---

## 6. Desktop Companion Release Rollback Runbook
1. If a newly tagged `vX.Y.Z` Windows installer has a regression, mark that GitHub Release as **Pre-release** or delete the bad `latest.yml` asset so `electron-updater` does not auto-serve it.
2. Re-publish the last known-good version as `vX.Y.(Z+1)` (monotonic semver ensures auto-updaters downgrade cleanly).
3. Local offline queues (`queue.json`) and DPAPI-encrypted configs (`devtrack-companion.json`) are forward/backward-compatible across patch releases.
