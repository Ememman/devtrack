# DevTrack API Documentation

Base URL (local development): `http://localhost:4000/api/v1`

## Response Envelope

All successful responses follow a consistent JSON envelope:

```json
{
  "success": true,
  "data": {},
  "timestamp": "2026-12-09T01:35:00.000Z"
}
```

All error responses follow:

```json
{
  "success": false,
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["email must be an email"],
  "path": "/api/v1/auth/login",
  "timestamp": "2026-12-09T01:35:00.000Z"
}
```

---

## Phase 1 Endpoints

### Health
- `GET /health` — Public health check returning API status, version, uptime, and MongoDB connection state.

### Authentication
- `POST /auth/register` — Register a new user account, create default `userpreferences` (with `Asia/Manila` schedule), and return `{ user, tokens }`.
- `POST /auth/login` — Authenticate with email + password and return `{ user, tokens }`.
- `POST /auth/refresh` — Exchange a valid refresh token for rotated `{ user, tokens }`.
- `POST /auth/logout` — Revoke the current refresh session (requires Bearer token or refresh token).
- `GET /auth/me` — Return the authenticated user's profile (requires Bearer access token).

### Users
- `GET /users/me` — Return the authenticated user's profile and preferences (requires Bearer access token).

---

## Planned Endpoint Groups (Phases 2–9)
- **GitHub (Phase 2)**: `/github/*`, `/repositories/*`, `/commits`, `/issues`, `/pull-requests`, `/activities/*`, `/webhooks/github`
- **Desktop & Browser (Phase 4–5)**: `/desktop/*`, `/schedules/*`
- **Productivity & Focus (Phase 6)**: `/productivity/*`, `/focus-sessions/*`
- **Developer Journey (Phase 7)**: `/journal/*`, `/projects/*`, `/goals/*`, `/achievements/*`, `/technologies/*`
- **Wrapped (Phase 8–9)**: `/wrapped/monthly`, `/wrapped/yearly`, `/wrapped/:id`


---

## Implemented Endpoints (Phases 1–4 Complete)

### Security, Auth & Audit
- `POST /auth/register`, `POST /auth/login` (with 5-attempt lockout + optional TOTP 2FA), `POST /auth/refresh` (HttpOnly cookie + CSRF + family reuse revocation), `POST /auth/logout`
- `POST /auth/verify-email/request`, `POST /auth/verify-email/confirm`, `POST /auth/password-reset/request`, `POST /auth/password-reset/confirm`
- `POST /auth/totp/setup`, `POST /auth/totp/enable`, `POST /auth/totp/disable`
- `GET /auth/sessions`, `DELETE /auth/sessions/:id`, `POST /auth/sessions/revoke-others`
- `GET /audit` — Security audit log viewer (`login`, `totp`, `apikey`, `settings`, `export`, `retention`)

### Health & External Cron
- `GET /health` — Active MongoDB ping + latency (`latencyMs`) + GitHub sync freshness (`sync.stale`)
- `POST /github/cron/sync-all` — External cron trigger protected by `X-Cron-Secret` (`CRON_SYNC_SECRET`) and backed by MongoDB distributed TTL lease locks (`SyncLock`)

### Desktop Segments, Time Correction & Auto-Mapping
- `POST /desktop/sync` — Batch ingest with `serverTime` returned for clock-skew correction
- `GET /desktop/segments`, `POST /desktop/segments`, `PATCH /desktop/segments/:id`, `DELETE /desktop/segments/:id`
- `POST /desktop/segments/:id/split`, `POST /desktop/segments/merge`, `POST /desktop/segments/restore` (undo)
- `POST /desktop/segments/auto-map`, `GET /desktop/segments/unassigned-summary`

### Productivity & Insights
- `GET /productivity/daily|weekly|monthly` — DST-safe IANA timezone bucketing, configurable `weekStartsOn`, seamless `DailyProductivityRollup` merging
- `GET /productivity/insights` — Focus Score (0–100), deep-work blocks, context switches, streak, week-over-week delta, 24h best-hours heatmap, weekly digest

### Settings, Data Lifecycle, Exports & Personal API Keys
- `GET /settings`, `PATCH /settings` (`timezone`, `weekStartsOn`, `rawSegmentRetentionDays`), `GET /settings/setup-health`
- `POST /settings/retention/compact` — Manual rollup-before-delete retention compaction
- `GET /settings/export` (JSON), `GET /settings/export/csv?dataset=segments|commits|journal|projects` (formula-injection-safe CSV)
- `GET /settings/api-keys`, `POST /settings/api-keys`, `DELETE /settings/api-keys/:id`
- `DELETE /settings/account` — Full cascade hard-delete across all user collections
