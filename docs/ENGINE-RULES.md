# DevTrack Time, Rollup & Focus Engine Rules (`ENGINE-RULES.md`)

This document is the authoritative specification for data correctness across DevTrack's desktop/browser tracking, overlap resolution, timezone/DST bucketing, manual time policy, Focus Score formula, rollup invalidation, and batch idempotency.

---

## 1. Overlap Resolution Policy (Foreground vs. Background)
Implemented in `apps/api/src/productivity/time-engine.ts` (`resolveForegroundOverlaps`).

- **Background Audio (`isBackgroundAudio: true`)**: Separated from foreground time completely. Background playback (e.g., Spotify while coding) never competes with foreground intervals and is never counted as distraction.
- **Foreground Sweep-Line Partition**: All foreground intervals are partitioned into strictly non-overlapping sub-intervals. For any overlapping millisecond, the highest-precedence segment wins:
  1. **Priority 40 — Manual Entry (`isManual: true`)**: Explicit user time corrections always override tracked intervals.
  2. **Priority 30 — Browser Extension Domain (`source === 'browser' && domain`)**: Specific active website domains override generic browser executables (`chrome.exe`, `msedge.exe`).
  3. **Priority 20 — Active Desktop Foreground (`source === 'desktop' && !isIdle`)**.
  4. **Priority 10 — Idle (`isIdle: true` or `classification === 'idle'`)**.
- **Multi-Device Tie-Breaker**: When two segments share equal priority (e.g., two laptops syncing simultaneously), the **most recently started** segment (`startedAt` descending) wins, with lexicographical `segmentId` ascending as the final deterministic tie-breaker.
- **Guarantee**: Total resolved foreground duration never exceeds the union of input intervals.
- **IDE Telemetry Separation (`IdeTelemetrySegment`)**: Opt-in VS Code heartbeats are stored in `idetelemetrysegments` and rolled up per workspace/language/branch independently of desktop `ActivitySegment` intervals. IDE telemetry is never double-counted into desktop Focus Score or foreground totals.

---

## 2. Timezone, DST & Midnight-Spanning Boundaries
Implemented in `packages/shared-utils/src/date.utils.ts` and `apps/api/src/productivity/time-engine.ts`.

- **Interval Querying**: All range queries match overlapping segments via `startedAt < rangeEnd && endedAt > rangeStart`, then clip exact boundary durations with `clipSegmentsToBounds()`.
- **Midnight-Spanning Segments**: A segment crossing local civil midnight (e.g., `23:30–00:30 Asia/Manila`) is split via `splitSegmentByLocalDay()` so each day receives only its exact share (`30m` on Day 1, `30m` on Day 2).
- **DST & Non-Integer Offsets**: `zonedWallTimeToUtc()` iteratively converges using `Intl.DateTimeFormat`, accurately handling:
  - 23-hour spring-forward days and 25-hour fall-back days (`America/New_York`)
  - 30-minute offsets (`Asia/Kolkata` +05:30) and 45-minute offsets (`Asia/Kathmandu` +05:45)
  - 30-minute DST transitions (`Australia/Lord_Howe`)
- **Week Start**: Controlled by `UserPreference.weekStartsOn` (`0` = Sunday, `1` = Monday default).

---

## 3. Manual Time Policy (Tracked vs. Manual Separation)
- `ActivitySegment.isManual` and `DailyProductivityRollup.trackedProductiveSeconds` / `manualProductiveSeconds` store tracked and manual productive time separately.
- **Productivity Summary & Project Totals**: Include both tracked and manual time (so manual corrections fix missing logged time accurately).
- **Focus Score & Productive Streaks**: **Exclude manual entries** (`!seg.isManual`). Manual entries cannot artificially inflate Focus Score or streaks.

---

## 4. Focus Score Formula (`v1`)
Implemented in `computeFocusScoreV1()` (`FOCUS_SCORE_VERSION = 'v1'`).

Given **tracked-only** inputs (`trackedProductiveSeconds`, `trackedActiveSeconds`, `deepWorkBlocksCount` where each block is ≥25m contiguous tracked productive time, and `contextSwitches`):

1. If `trackedActiveSeconds === 0`, return `0`.
2. `productiveRatio = clamp(trackedProductiveSeconds / trackedActiveSeconds, 0, 1)`
3. `baseScore = productiveRatio * 85`
4. `deepWorkBonus = min(15, deepWorkBlocksCount * 3)`
5. `switchesPerHour = contextSwitches / max(0.5, trackedActiveSeconds / 3600)`
6. `switchPenalty = min(25, round(switchesPerHour * 0.8))`
7. `score = clamp(round(baseScore + deepWorkBonus - switchPenalty), 0, 100)`

---

## 5. `DailyProductivityRollup` Invalidation Matrix
- **Compacted Rollups (`compactedFromRaw: true`)**: Created only by `DataLifecycleService.compactUserSegments()` *after* overlap resolution and local-day splitting; raw segments for compacted intervals are deleted only after the rollup upsert succeeds.
- **Read Merging**: `ProductivityService.getProductivitySummary()` merges only `compactedFromRaw !== false` rollups with live raw segments, eliminating raw+rollup double-counting.
- **Invalidation Triggers**:
  - `ingestBatch` (late/out-of-order offline syncs), `createManualSegment`, `updateSegment`, `splitSegment`, `mergeSegments`, `deleteSegment`, `restoreSegments` (Undo), and `autoMapSegmentsToProjects` invalidate affected local `dateKey`s.
  - `PATCH /api/v1/settings` with `timezone` or `weekStartsOn` invalidates all rollups for that user (`invalidateAllRollupsForUser`).

---

## 6. Server-Side Batch Idempotency (`X-Idempotency-Key`)
- Collection `syncbatchidempotencies` enforces a unique index `{ userId: 1, idempotencyKey: 1 }` with a 30-day TTL on `expiresAt`.
- `POST /api/v1/desktop/sync` and `POST /api/v1/desktop/activities/batch` atomically claim the key before processing. A duplicate key (`11000`) returns `{ received, inserted: 0, deduplicated: true, serverTime }` immediately.
- Individual segments also enforce `{ userId: 1, segmentId: 1 }` uniqueness, and read-time overlap resolution guarantees clock-skew corrections can never double-count overlapping intervals.
