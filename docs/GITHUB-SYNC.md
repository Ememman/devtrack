# GitHub Sync Engine Specification (`GITHUB-SYNC.md`)

## 1. Rate-Limit & Retry Strategy
Implemented in `apps/api/src/github/github-client.util.ts` (`githubRequestWithRetry`).
- **Primary Rate Limit (`403` + `x-ratelimit-remaining: 0`)**: Fails fast with `GitHubRateLimitError` reporting the exact UTC reset timestamp (`x-ratelimit-reset`).
- **Secondary Rate Limits (`429` or `403` with `Retry-After` / `"secondary rate limit"`)**: Honors `Retry-After` (seconds or HTTP-date, capped at 15s) or applies jittered exponential backoff up to `maxRetries = 2`.
- **Transient Upstream Errors (`502`, `503`, `504`)**: Automatically retried with jittered backoff.
- **Per-User Budget**: Each sync run enforces a `250`-request budget (`GitHubRequestBudget`) so one account cannot starve others.

## 2. Incremental Sync & Edge Cases
- **Commit `since` Cursor**: Subsequent syncs pass `since = lastSyncedAt - 5m` (5-minute overlap buffer handles clock skew while avoiding full commit history re-fetches).
- **ETag Support**: `githubRequestWithRetry` supports `If-None-Match` (`304 Not Modified`) for conditional polling.
- **Bot Filtering & Co-Authors**: `isBotAuthor()` skips automated bot commits (`dependabot[bot]`, `renovate[bot]`, `github-actions`, etc.); `extractCoAuthors()` parses `Co-authored-by:` trailers.
- **Idempotency**: All repositories (`{ userId, githubRepoId }`), commits (`{ userId, repositoryId, sha }`), issues, PRs, reviews, and releases use upsert keys so force-pushes, re-runs, and partial-failure retries never duplicate records.

## 3. Token Lifecycle (`needsReauth`)
- When GitHub returns `401` (`GitHubTokenInvalidError`) or decryption fails, `GitHubAccount` is marked `{ needsReauth: true, reauthReason }`.
- `runScheduledFallbackSync()` skips accounts with `needsReauth: true` to stop blind retries, and returns HTTP `400` (never `401`, avoiding DevTrack JWT refresh loops) on manual sync.
- Reconnecting GitHub via Settings or OAuth immediately clears `{ needsReauth: false, reauthReason: null }`.

## 4. Webhooks & Deduplication
- **Signature**: HMAC-SHA256 (`X-Hub-Signature-256`) verified with `crypto.timingSafeEqual` against raw request bytes (`rawBody: true`).
- **Event Allow-List**: Only `push`, `pull_request`, `issues`, `release`, `repository`, and `ping` are processed; all other event types return `{ received: true, ignored: true }`.
- **Delivery Dedupe**: `X-GitHub-Delivery` is claimed atomically in `webhookdeliveries` (unique index + 30-day TTL).

## 5. `SyncLock` Lease Heartbeat & External Cron (`CRON_SYNC_SECRET`)
- `SyncLockService` acquires a 10-minute TTL MongoDB lease (`github:sync:<userId>`) and renews it every 2 minutes via `renewLease()` during long backfills, releasing in `finally`.
- `runScheduledFallbackSync()` sorts active accounts by `lastSyncedAt: 1` (oldest-synced first) for multi-user fairness.
- **Rotating `CRON_SYNC_SECRET`**:
  1. Generate a new 32-byte hex secret (`openssl rand -hex 32`).
  2. Update `CRON_SYNC_SECRET` in Render Environment Variables and save (triggers restart).
  3. Update the `X-Cron-Secret` header in your external cron scheduler (`cron-job.org` / UptimeRobot).
- **Render Cold-Start Resilience**: Configure external cron with a 60s request timeout and 1 automatic retry after 30s; `GET /api/v1/health` reports `sync.lastGitHubSyncAt` and `sync.stale` (>120m) so `SystemStatusBanner` alerts the user if scheduled syncs stop.
