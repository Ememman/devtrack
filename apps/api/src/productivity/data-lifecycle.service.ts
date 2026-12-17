import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { DEFAULT_TIMEZONE, formatDateKeyInTimeZone, safeTimeZone } from '@devtrack/shared-utils';
import { Model, Types } from 'mongoose';
import {
  ActivitySegment,
  ActivitySegmentDocument,
  DailyProductivityRollup,
  DailyProductivityRollupDocument,
  UserPreference,
  UserPreferenceDocument,
} from '../schemas';
import { resolveForegroundOverlaps, splitSegmentByLocalDay } from './time-engine';

export interface CompactionResult {
  skipped: boolean;
  dryRun?: boolean;
  retentionDays: number;
  rolledUpDays: number;
  deletedSegments: number;
  softDeletedSegments?: number;
}

export interface CompactionOptions {
  dryRun?: boolean;
  /** When > 0, marks rolled-up raw segments with `softDeletedAt` instead of immediate hard delete */
  softDeleteGraceDays?: number;
}

@Injectable()
export class DataLifecycleService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DataLifecycleService.name);
  private compactionTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly configService: ConfigService,
    @InjectModel(ActivitySegment.name)
    private readonly segmentModel: Model<ActivitySegmentDocument>,
    @InjectModel(DailyProductivityRollup.name)
    private readonly rollupModel: Model<DailyProductivityRollupDocument>,
    @InjectModel(UserPreference.name)
    private readonly prefModel: Model<UserPreferenceDocument>,
  ) {}

  onModuleInit(): void {
    const enabled = this.configService.get<string>('ENABLE_IN_PROCESS_SYNC_CRON');
    if (enabled === 'false') return;
    // Run daily compaction every 24 hours
    this.compactionTimer = setInterval(() => {
      void this.compactAllUsers().catch((err: unknown) => {
        this.logger.warn(
          `Scheduled compaction failed: ${err instanceof Error ? err.message : 'unknown'}`,
        );
      });
    }, 24 * 60 * 60 * 1000);
  }

  onModuleDestroy(): void {
    if (this.compactionTimer) {
      clearInterval(this.compactionTimer);
      this.compactionTimer = null;
    }
  }

  async compactAllUsers(): Promise<{ usersProcessed: number; deletedSegments: number }> {
    const prefs = await this.prefModel
      .find({ rawSegmentRetentionDays: { $gt: 0 } })
      .select({ userId: 1 })
      .lean()
      .exec();

    let deletedSegments = 0;
    for (const pref of prefs) {
      const res = await this.compactUserSegments(pref.userId.toString());
      deletedSegments += res.deletedSegments;
    }
    return { usersProcessed: prefs.length, deletedSegments };
  }

  /**
   * Invalidates DailyProductivityRollup entries affected by segment mutations or late syncs.
   * Non-compacted rollups are deleted so reads recompute fresh from raw segments;
   * compacted rollups are marked `stale: true` (preserving compacted history while flagging recompute).
   */
  async invalidateRollupsForDates(userId: string, dates: Date[]): Promise<number> {
    if (dates.length === 0) return 0;
    const userObjId = new Types.ObjectId(userId);
    const pref = await this.prefModel.findOne({ userId: userObjId }).lean().exec();
    const timezone = safeTimeZone(pref?.timezone, DEFAULT_TIMEZONE);

    const keySet = new Set<string>();
    for (const d of dates) {
      if (!Number.isNaN(d.getTime())) {
        keySet.add(formatDateKeyInTimeZone(d, timezone));
      }
    }
    const dateKeys = Array.from(keySet);
    if (dateKeys.length === 0) return 0;

    await this.rollupModel.deleteMany({
      userId: userObjId,
      dateKey: { $in: dateKeys },
      compactedFromRaw: false,
    });
    const res = await this.rollupModel.updateMany(
      { userId: userObjId, dateKey: { $in: dateKeys }, compactedFromRaw: { $ne: false } },
      { $set: { stale: true } },
    );
    return res.modifiedCount ?? 0;
  }

  /**
   * Invalidates all rollups for a user (e.g. when `timezone` or `weekStartsOn` changes).
   */
  async invalidateAllRollupsForUser(userId: string): Promise<number> {
    const userObjId = new Types.ObjectId(userId);
    await this.rollupModel.deleteMany({ userId: userObjId, compactedFromRaw: false });
    const res = await this.rollupModel.updateMany(
      { userId: userObjId, compactedFromRaw: { $ne: false } },
      { $set: { stale: true } },
    );
    return res.modifiedCount ?? 0;
  }

  /**
   * Rolls up raw `ActivitySegment` documents older than the user's configured
   * `rawSegmentRetentionDays` into `DailyProductivityRollup` before deleting them.
   * Safe and idempotent: never deletes raw segments unless their rollup succeeded.
   */
  async compactUserSegments(
    userId: string,
    now: Date = new Date(),
    options: CompactionOptions = {},
  ): Promise<CompactionResult> {
    const dryRun = Boolean(options.dryRun);
    const softDeleteGraceDays = Math.max(0, options.softDeleteGraceDays ?? 0);
    const userObjId = new Types.ObjectId(userId);
    const pref = await this.prefModel.findOne({ userId: userObjId }).lean().exec();
    const retentionDays = pref?.rawSegmentRetentionDays ?? 180;
    const timezone = safeTimeZone(pref?.timezone, DEFAULT_TIMEZONE);

    if (!retentionDays || retentionDays <= 0) {
      return {
        skipped: true,
        ...(dryRun ? { dryRun: true } : {}),
        retentionDays: 0,
        rolledUpDays: 0,
        deletedSegments: 0,
      };
    }

    // Purge any previously soft-deleted segments whose grace window has elapsed
    let purgedFromSoftDelete = 0;
    if (!dryRun && softDeleteGraceDays > 0 && typeof this.segmentModel.deleteMany === 'function') {
      const purgeCutoff = new Date(now.getTime() - softDeleteGraceDays * 86_400_000);
      const purged = await this.segmentModel.deleteMany({
        userId: userObjId,
        softDeletedAt: { $ne: null, $lt: purgeCutoff },
      });
      purgedFromSoftDelete = purged.deletedCount ?? 0;
    }

    const cutoff = new Date(now.getTime() - retentionDays * 86_400_000);
    const expired = await this.segmentModel
      .find({
        userId: userObjId,
        startedAt: { $lt: cutoff },
        $or: [{ softDeletedAt: null }, { softDeletedAt: { $exists: false } }],
      })
      .sort({ startedAt: 1 })
      .limit(5000)
      .lean()
      .exec();

    if (expired.length === 0) {
      return {
        skipped: false,
        ...(dryRun ? { dryRun: true } : {}),
        retentionDays,
        rolledUpDays: 0,
        deletedSegments: purgedFromSoftDelete,
      };
    }

    // Resolve overlaps across expired segments first, then split midnight-spanning segments by local day
    const { foreground: resolvedFg, background: resolvedBg } = resolveForegroundOverlaps(expired);
    const byDay = new Map<
      string,
      {
        fg: typeof resolvedFg;
        bg: typeof resolvedBg;
        rawIds: Set<Types.ObjectId>;
      }
    >();

    const ensureBucket = (dateKey: string) => {
      let bucket = byDay.get(dateKey);
      if (!bucket) {
        bucket = { fg: [], bg: [], rawIds: new Set<Types.ObjectId>() };
        byDay.set(dateKey, bucket);
      }
      return bucket;
    };

    for (const seg of resolvedFg) {
      for (const slice of splitSegmentByLocalDay(seg, timezone)) {
        ensureBucket(slice.dateKey).fg.push(slice.segment);
      }
    }
    for (const seg of resolvedBg) {
      for (const slice of splitSegmentByLocalDay(seg, timezone)) {
        ensureBucket(slice.dateKey).bg.push(slice.segment);
      }
    }
    for (const raw of expired) {
      const dateKey = formatDateKeyInTimeZone(new Date(raw.startedAt), timezone);
      ensureBucket(dateKey).rawIds.add(raw._id);
    }

    let rolledUpDays = 0;
    let deletedSegments = purgedFromSoftDelete;
    let softDeletedSegments = 0;

    if (dryRun) {
      return {
        skipped: false,
        dryRun: true,
        retentionDays,
        rolledUpDays: byDay.size,
        deletedSegments: expired.length,
      };
    }

    for (const [dateKey, bucket] of byDay.entries()) {
      let productiveSeconds = 0;
      let trackedProductiveSeconds = 0;
      let manualProductiveSeconds = 0;
      let distractingSeconds = 0;
      let neutralSeconds = 0;
      let idleSeconds = 0;
      let unclassifiedSeconds = 0;
      let backgroundAudioSeconds = 0;
      let totalSwitches = 0;
      let distractionSessionsCount = 0;
      const appTotals = new Map<string, number>();

      for (const bg of bucket.bg) {
        backgroundAudioSeconds += bg.durationSeconds;
      }

      let prevLabel: string | null = null;
      for (const seg of bucket.fg) {
        if (seg.isIdle || seg.classification === 'idle') {
          idleSeconds += seg.durationSeconds;
          prevLabel = null;
          continue;
        }
        const label = seg.domain ?? seg.appName;
        appTotals.set(label, (appTotals.get(label) ?? 0) + seg.durationSeconds);

        if (seg.classification === 'productive') {
          productiveSeconds += seg.durationSeconds;
          if (seg.isManual) manualProductiveSeconds += seg.durationSeconds;
          else trackedProductiveSeconds += seg.durationSeconds;
        } else if (seg.classification === 'distracting') {
          distractingSeconds += seg.durationSeconds;
          distractionSessionsCount++;
        } else if (seg.classification === 'neutral') neutralSeconds += seg.durationSeconds;
        else unclassifiedSeconds += seg.durationSeconds;

        if (prevLabel && prevLabel !== label) totalSwitches++;
        prevLabel = label;
      }

      const existing = await this.rollupModel
        .findOne({ userId: userObjId, dateKey })
        .lean()
        .exec();

      const mergedApps = new Map<string, number>();
      for (const item of existing?.topApps ?? []) {
        mergedApps.set(item.name, (mergedApps.get(item.name) ?? 0) + item.seconds);
      }
      for (const [name, seconds] of appTotals.entries()) {
        mergedApps.set(name, (mergedApps.get(name) ?? 0) + seconds);
      }

      const topApps = Array.from(mergedApps.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 15)
        .map(([name, seconds]) => ({ name, seconds }));

      await this.rollupModel.findOneAndUpdate(
        { userId: userObjId, dateKey },
        {
          $set: {
            timezone,
            topApps,
            compactedAt: now,
            compactedFromRaw: true,
            stale: false,
          },
          $inc: {
            productiveSeconds,
            trackedProductiveSeconds,
            manualProductiveSeconds,
            distractingSeconds,
            neutralSeconds,
            idleSeconds,
            unclassifiedSeconds,
            backgroundAudioSeconds,
            totalSwitches,
            distractionSessionsCount,
            segmentCount: bucket.rawIds.size,
          },
        },
        { upsert: true, new: true },
      );

      const ids = Array.from(bucket.rawIds);
      if (ids.length > 0) {
        if (softDeleteGraceDays > 0) {
          const softRes = await this.segmentModel.updateMany(
            { _id: { $in: ids } },
            { $set: { softDeletedAt: now } },
          );
          softDeletedSegments += softRes.modifiedCount ?? 0;
        } else {
          const del = await this.segmentModel.deleteMany({ _id: { $in: ids } });
          deletedSegments += del.deletedCount ?? 0;
        }
      }
      rolledUpDays++;
    }

    return {
      skipped: false,
      retentionDays,
      rolledUpDays,
      deletedSegments,
      ...(softDeleteGraceDays > 0 ? { softDeletedSegments } : {}),
    };
  }
}
