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

export interface CompactionResult {
  skipped: boolean;
  retentionDays: number;
  rolledUpDays: number;
  deletedSegments: number;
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
   * Rolls up raw `ActivitySegment` documents older than the user's configured
   * `rawSegmentRetentionDays` into `DailyProductivityRollup` before deleting them.
   * Safe and idempotent: never deletes raw segments unless their rollup succeeded.
   */
  async compactUserSegments(userId: string, now: Date = new Date()): Promise<CompactionResult> {
    const userObjId = new Types.ObjectId(userId);
    const pref = await this.prefModel.findOne({ userId: userObjId }).lean().exec();
    const retentionDays = pref?.rawSegmentRetentionDays ?? 180;
    const timezone = safeTimeZone(pref?.timezone, DEFAULT_TIMEZONE);

    if (!retentionDays || retentionDays <= 0) {
      return { skipped: true, retentionDays: 0, rolledUpDays: 0, deletedSegments: 0 };
    }

    const cutoff = new Date(now.getTime() - retentionDays * 86_400_000);
    const expired = await this.segmentModel
      .find({ userId: userObjId, startedAt: { $lt: cutoff } })
      .sort({ startedAt: 1 })
      .limit(5000)
      .lean()
      .exec();

    if (expired.length === 0) {
      return { skipped: false, retentionDays, rolledUpDays: 0, deletedSegments: 0 };
    }

    const byDay = new Map<string, typeof expired>();
    for (const seg of expired) {
      const dateKey = formatDateKeyInTimeZone(new Date(seg.startedAt), timezone);
      const list = byDay.get(dateKey) ?? [];
      list.push(seg);
      byDay.set(dateKey, list);
    }

    let rolledUpDays = 0;
    let deletedSegments = 0;

    for (const [dateKey, daySegments] of byDay.entries()) {
      let productiveSeconds = 0;
      let distractingSeconds = 0;
      let neutralSeconds = 0;
      let idleSeconds = 0;
      let unclassifiedSeconds = 0;
      let backgroundAudioSeconds = 0;
      let totalSwitches = 0;
      let distractionSessionsCount = 0;
      const appTotals = new Map<string, number>();

      let prevLabel: string | null = null;
      for (const seg of daySegments) {
        if (seg.isBackgroundAudio) {
          backgroundAudioSeconds += seg.durationSeconds;
          continue;
        }
        if (seg.isIdle || seg.classification === 'idle') {
          idleSeconds += seg.durationSeconds;
          prevLabel = null;
          continue;
        }
        const label = seg.domain ?? seg.appName;
        appTotals.set(label, (appTotals.get(label) ?? 0) + seg.durationSeconds);

        if (seg.classification === 'productive') productiveSeconds += seg.durationSeconds;
        else if (seg.classification === 'distracting') {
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
          },
          $inc: {
            productiveSeconds,
            distractingSeconds,
            neutralSeconds,
            idleSeconds,
            unclassifiedSeconds,
            backgroundAudioSeconds,
            totalSwitches,
            distractionSessionsCount,
            segmentCount: daySegments.length,
          },
        },
        { upsert: true, new: true },
      );

      const ids = daySegments.map((s) => s._id);
      const del = await this.segmentModel.deleteMany({ _id: { $in: ids } });
      rolledUpDays++;
      deletedSegments += del.deletedCount ?? 0;
    }

    return { skipped: false, retentionDays, rolledUpDays, deletedSegments };
  }
}
