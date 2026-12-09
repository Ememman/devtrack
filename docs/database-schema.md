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
