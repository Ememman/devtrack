# DevTrack Database Schema Design (MongoDB / Mongoose)

All collections store timestamps in **UTC** (`createdAt`, `updatedAt`), enforce **user-level data isolation** via `userId` (`ObjectId` referencing `users`), and use compound indexes optimized for time-range queries. Reporting boundaries default to `Asia/Manila` unless overridden in `userpreferences`.

## Phase 1 Implemented Collections

### `users`
Stores core account identity and authentication credentials.
- `_id`: `ObjectId`
- `email`: `string` (unique, lowercase, indexed)
- `username`: `string` (unique, indexed)
- `name`: `string`
- `passwordHash`: `string` (bcrypt hash, `select: false`)
- `avatarUrl`: `string` (optional)
- `timezone`: `string` (default: `'Asia/Manila'`)
- `isActive`: `boolean` (default: `true`)
- `lastLoginAt`: `Date` (optional)
- `createdAt`, `updatedAt`: `Date`

### `sessions`
Tracks active refresh-token sessions for web and future desktop devices so sessions can be rotated or revoked cleanly.
- `_id`: `ObjectId`
- `userId`: `ObjectId` (ref `User`, indexed)
- `refreshTokenHash`: `string` (SHA-256 hash of refresh token, indexed)
- `deviceType`: `'web' | 'desktop' | 'extension'`
- `userAgent`: `string` (optional)
- `ipAddress`: `string` (optional)
- `expiresAt`: `Date` (TTL index for automatic cleanup)
- `revokedAt`: `Date | null`
- `createdAt`, `updatedAt`: `Date`

### `userpreferences`
Stores per-user configuration defaults initialized on registration.
- `_id`: `ObjectId`
- `userId`: `ObjectId` (ref `User`, unique index)
- `timezone`: `string` (default: `'Asia/Manila'`)
- `theme`: `'dark' | 'light' | 'system'` (default: `'dark'`)
- `idleThresholdMinutes`: `number` (default: `5`)
- `includeNeutralInProductivity`: `boolean` (default: `true`)
- `workingSchedule`: array of 7 daily windows (Mon 08:00–17:00, Tue–Fri 09:00–18:00, Sat–Sun disabled)
- `createdAt`, `updatedAt`: `Date`

---

## Planned Collections (Phases 2–9)

| Domain | Collections | Phase |
| --- | --- | --- |
| **Authentication** | `githubaccounts` | Phase 2 |
| **GitHub** | `repositories`, `activities`, `commits`, `issues`, `pullrequests`, `reviews`, `releases` | Phase 2–3 |
| **Desktop Tracking** | `applications`, `applicationsessions`, `activitysegments`, `browsersessions`, `trackingschedules`, `applicationcategories`, `devices` | Phase 4–5 |
| **Productivity** | `focusSessions`, `productivityreports`, `distractionsessions` | Phase 6 |
| **Developer Journey** | `projects`, `projectmilestones`, `journalentries`, `technologies`, `goals`, `achievements` | Phase 7 |
| **Wrapped** | `monthlyreports`, `yearlyreports` (immutable historical snapshots) | Phase 8–9 |
| **System** | `notifications`, `synclogs` | Phase 2+ |

### Data Integrity & Idempotency Guarantees
- **GitHub records**: Unique compound indexes on `(userId, githubId)` or `(userId, repositoryId, sha)` prevent duplicate ingestion across webhooks, backfill, and scheduled fallback syncs.
- **Desktop segments**: Unique client-generated `segmentId` per `(userId, deviceId, segmentId)` ensures batch retries are idempotent and never double-count browser vs. desktop foreground usage.


## Data Lifecycle, Compaction & Atlas Storage Estimates (M0 Free Tier)

### Retention & Rollup Strategy
- **Raw `activitysegments`**: Retained for the user's configured `rawSegmentRetentionDays` (`90`, `180` default, `365`, or `0` for forever).
- **`dailyproductivityrollups`**: Before any raw segment older than `rawSegmentRetentionDays` is deleted, `DataLifecycleService` aggregates its day (bucketed in the user's IANA `timezone`) into `dailyproductivityrollups` (`{ userId, dateKey }` unique index). Raw segments are deleted only after the rollup upsert succeeds.
- **`auditlogs`**: Automatic 180-day MongoDB TTL index on `createdAt`.
- **`webhookdeliveries`**: Automatic 30-day MongoDB TTL index on `expiresAt`.
- **`synclocks`**: Automatic TTL index on `expiresAt` (short 15-minute leases).

### MongoDB Atlas M0 (512 MB) Single-User Storage Estimate
| Collection | Approx. Doc Size | Annual Volume (1 active dev) | Estimated Size / Year |
| --- | --- | --- | --- |
| `activitysegments` (raw, 180d retention) | ~450 B | ~30,000–60,000 docs (capped at 180d) | ~14–27 MB |
| `dailyproductivityrollups` | ~600 B | 365 docs | ~0.2 MB |
| `commits`, `pullrequests`, `issues` | ~700 B | ~3,000–8,000 docs | ~3–6 MB |
| `activities`, `notifications`, `auditlogs` | ~400 B | ~10,000 docs (TTL-bounded) | ~4 MB |
| **Total (including compound indexes)** | — | — | **~25–45 MB / 512 MB (<10% of M0)** |
