# DevTrack Data Inventory & Retention Matrix

> [!NOTE]
> **Engineering-Verified Inventory:** Generated directly from `apps/api/src/schemas/*.ts`, `apps/desktop/src/main/*`, and `apps/browser-extension/src/*`. Update this table whenever a new Mongoose collection or local file is introduced.

## 1. MongoDB Atlas Collections (Server-Side)

| Collection | Model | What Is Stored | Secrets / PII Protection | Retention & Deletion |
| :--- | :--- | :--- | :--- | :--- |
| `users` | `User` | Email, name, username, avatar URL, timezone, OAuth IDs, 2FA status | `passwordHash` (`scrypt`), `totpSecretEncrypted` (AES-256-GCM), `totpRecoveryCodeHashes` (`select: false`, stripped from exports) | Hard-deleted on account deletion |
| `userpreferences` | `UserPreference` | Theme, timezone, `weekStartsOn`, `rawSegmentRetentionDays`, working schedule, consent version/timestamp, per-feature opt-ins | No secrets | Cascade-deleted on account deletion |
| `sessions` | `Session` | Active refresh-token family metadata, user-agent, IP | Only SHA-256 `refreshTokenHash` stored | TTL auto-expires at `expiresAt`; cascade-deleted |
| `apikeys` | `ApiKey` | Key name, prefix (`dt_pat_...`), scopes, `lastUsedAt`, `expiresAt` | Only SHA-256 `keyHash` stored (`select: false`) | Revocable anytime; cascade-deleted |
| `devices` | `Device` | Device name, platform, last heartbeat & status | Only SHA-256 `tokenHash` stored (`select: false`) | Revocable anytime; cascade-deleted |
| `githubaccounts` | `GitHubAccount` | GitHub user ID, username, sync cursor/ETag, contribution calendar cache | OAuth/PAT encrypted with versioned AES-256-GCM keyring (`kid`) | Deleted on disconnect or account deletion |
| `repositories`, `commits`, `issues`, `pullrequests`, `reviews`, `releases`, `activities` | GitHub Models | Repository & contribution metadata (no source code) | Private repo names masked in public Wrapped shares | Cascade-deleted on account deletion |
| `cideploymentevents` | `CiDeploymentEvent` | GitHub Actions `workflow_run` & `deployment_status` webhook summaries (workflow/env name, branch, status, duration, URL) | Metadata only (no logs, secrets, or source code) | Included in JSON export & cascade-deleted on account deletion |
| `activitysegments` | `ActivitySegment` | Foreground app name, executable, redacted title, allowed domain, duration, classification, `isManual`, `projectId` | Server-side `enforceServerPrivacy` + local Electron blocklist/title-stripping | User-configurable (`90`/`180`/`365`d/`Forever`), 7d soft-delete grace before purge; cascade-deleted |
| `idetelemetrysegments` | `IdeTelemetrySegment` | Opt-in VS Code workspace basename, `languageId`, optional Git branch, duration | Strictly opt-in (`optInIdeTelemetry: false` default); full local paths stripped to basename; never collects code, filenames, or keystrokes | Covered by JSON export & cascade-deleted on account deletion |
| `calendarsources`, `calendarevents` | `CalendarSource`, `CalendarEvent` | Opt-in read-only `.ics` busy/meeting time blocks (`startedAt`, `endedAt`, `durationMinutes`, `isAllDay`, optional redacted `title`) | Strictly opt-in (`optInCalendarSync: false` default); feed URLs encrypted with AES-256-GCM keyring (`select: false`, omitted from exports); titles stripped by default; never stores attendees, descriptions, or meeting links | Covered by JSON export, removable per source, & cascade-deleted on account deletion |
| `aisummaries` | `AiSummary` | Opt-in generated Markdown summaries, approved aggregate-only `payloadSnapshot`, and SHA-256 `payloadHash` | Strictly opt-in (`optInAiSummaries: false` default); requires SHA-256 hash confirmation of previewed aggregate JSON; never includes source code, commit messages, raw window titles, emails, or secrets | Covered by JSON export, individually deletable, & cascade-deleted on account deletion |
| `dailyproductivityrollups` | `DailyProductivityRollup` | Pre-aggregated per-day productive/distracting/neutral/idle totals & Focus Score | Aggregate numbers only (no window titles) | Retained across raw compaction; cascade-deleted on account deletion |
| `applicationsessions`, `browsersessions`, `distractionsessions`, `trackingschedules`, `trackedapplications` | Desktop Models | App/browser/distraction summaries, schedule windows, classification rules | No secrets | Cascade-deleted on account deletion |
| `projects`, `milestones`, `journalentries`, `technologies`, `goals`, `achievements`, `focussessions` | Journey Models | User-authored projects, notes, goals, focus timers | User-scoped (`userId`) | Cascade-deleted on account deletion |
| `monthlyreports`, `yearlyreports` | Wrapped Models | Frozen monthly/yearly Wrapped snapshots | Private repos masked on public share | Cascade-deleted on account deletion |
| `wrappedsharelinks` | `WrappedShareLink` | `reportId`, `periodType`, `maskPrivateRepos`, `viewsCount`, `expiresAt`, `revokedAt` | Only SHA-256 `tokenHash` stored (`select: false`) | Mongo TTL auto-expires at `expiresAt`; revocable; cascade-deleted |
| `auditlogs` | `AuditLog` | Security action name, sanitized metadata, IP/UA, timestamp | Secrets scrubbed before write | Cascade-deleted on account deletion |
| `synclogs`, `notifications`, `syncbatchidempotencies` | Operational Models | Sync audit entries, in-app alerts, batch idempotency keys | `syncbatchidempotencies` TTL auto-expires (7d) | Cascade-deleted on account deletion |

## 2. Client-Side / On-Device Storage

| Component | Storage Mechanism | What Is Stored | Retention |
| :--- | :--- | :--- | :--- |
| **Web App (`apps/web`)** | In-memory JS + HttpOnly `dt_refresh_token` + `dt_csrf_token` cookies | Access token (memory only — never in `localStorage`), theme preference (`localStorage`) | Cleared on logout / cookie expiry |
| **Electron Companion (`apps/desktop`)** | Electron `safeStorage` (Windows DPAPI) + `%APPDATA%/devtrack/offline-queue.json` & `quarantine.json` | Device token, bridge secret, unsynced segment batches (v1 schema) | Queue capped at 5,000 segments / 30 days; cleared on uninstall |
| **Browser Extension (`apps/browser-extension`)** | `chrome.storage.local` | Bridge pairing secret, user-configured domain allow-list | Cleared when extension is removed |
| **VS Code Extension (`apps/vscode-extension`)** | `ExtensionContext.secrets` (OS keychain/DPAPI) + `globalState` | Scoped `dt_pat_*` (`write:ide`) token, unsent metadata heartbeat buffer (FIFO cap 500) | Cleared when extension is uninstalled |

## 3. Backup-Retention Caveat
- Deleting an account immediately executes hard `deleteMany` across all live MongoDB Atlas collections.
- Encrypted MongoDB Atlas point-in-time backups roll off automatically on the Atlas cluster's configured snapshot retention window (typically **7–35 days**). Backups are never accessed for routine queries and are only restored during disaster recovery.
