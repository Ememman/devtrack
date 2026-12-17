import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { ActivityEventRecord, ProductivitySummary } from '@devtrack/shared-types';
import {
  DEFAULT_TIMEZONE,
  formatDateKeyInTimeZone,
  getDayBoundsInTimeZone,
  getMonthBoundsInTimeZone,
  getWeekBoundsInTimeZone,
  getZonedParts,
  safeTimeZone,
} from '@devtrack/shared-utils';
import { Model, Types } from 'mongoose';
import {
  Activity,
  ActivityDocument,
  ActivitySegment,
  ActivitySegmentDocument,
  DailyProductivityRollup,
  DailyProductivityRollupDocument,
  FocusSession,
  FocusSessionDocument,
  JournalEntry,
  JournalEntryDocument,
  UserPreference,
  UserPreferenceDocument,
} from '../schemas';
import {
  clipSegmentsToBounds,
  computeFocusScoreV1,
  FOCUS_SCORE_VERSION,
  resolveForegroundOverlaps,
} from './time-engine';

@Injectable()
export class ProductivityService {
  constructor(
    @InjectModel(ActivitySegment.name)
    private readonly segmentModel: Model<ActivitySegmentDocument>,
    @InjectModel(DailyProductivityRollup.name)
    private readonly rollupModel: Model<DailyProductivityRollupDocument>,
    @InjectModel(FocusSession.name)
    private readonly focusModel: Model<FocusSessionDocument>,
    @InjectModel(Activity.name)
    private readonly activityModel: Model<ActivityDocument>,
    @InjectModel(JournalEntry.name)
    private readonly journalModel: Model<JournalEntryDocument>,
    @InjectModel(UserPreference.name)
    private readonly preferenceModel: Model<UserPreferenceDocument>,
  ) {}

  async getProductivitySummary(
    userId: string,
    period: 'daily' | 'weekly' | 'monthly',
    dateStr?: string,
  ): Promise<ProductivitySummary> {
    const userObjId = new Types.ObjectId(userId);
    const prefs = await this.preferenceModel
      .findOne({ userId: userObjId })
      .lean()
      .exec();

    const timezone = safeTimeZone(prefs?.timezone, DEFAULT_TIMEZONE);
    const includeNeutral = prefs?.includeNeutralInProductivity ?? true;
    const weekStartsOn = (prefs?.weekStartsOn === 0 ? 0 : 1) as 0 | 1;

    const anchor = dateStr ? new Date(dateStr) : new Date();
    let start: Date;
    let end: Date;

    if (period === 'daily') {
      const bounds = getDayBoundsInTimeZone(dateStr ?? anchor, timezone);
      start = bounds.start;
      end = bounds.end;
    } else if (period === 'weekly') {
      const bounds = getWeekBoundsInTimeZone(anchor, timezone, weekStartsOn);
      start = bounds.start;
      end = bounds.end;
    } else {
      const bounds = getMonthBoundsInTimeZone(anchor, timezone);
      start = bounds.start;
      end = bounds.end;
    }

    const startKey = formatDateKeyInTimeZone(start, timezone);
    const endKey = formatDateKeyInTimeZone(end, timezone);

    const [rawSegments, rollups] = await Promise.all([
      this.segmentModel
        .find({
          userId: userObjId,
          startedAt: { $lt: end },
          endedAt: { $gt: start },
        })
        .sort({ startedAt: 1 })
        .lean()
        .exec(),
      this.rollupModel
        .find({
          userId: userObjId,
          dateKey: { $gte: startKey, $lte: endKey },
          compactedFromRaw: { $ne: false },
        })
        .lean()
        .exec(),
    ]);

    // Clip midnight-spanning segments to [start, end] and deterministically resolve foreground overlaps
    const clippedSegments = clipSegmentsToBounds(rawSegments, start, end);
    const { foreground: resolvedFg, background: resolvedBg } =
      resolveForegroundOverlaps(clippedSegments);
    const segments = [...resolvedFg, ...resolvedBg];

    let productiveSeconds = 0;
    let distractingSeconds = 0;
    let neutralSeconds = 0;
    let idleSeconds = 0;
    let unclassifiedSeconds = 0;
    let backgroundAudioSeconds = 0;

    let longestProductiveSessionSeconds = 0;
    let longestDistractionSeconds = 0;
    let distractionSessionsCount = 0;
    let totalSwitches = 0;
    let productiveToDistractingSwitches = 0;
    let distractingToProductiveSwitches = 0;

    const appTotals = new Map<string, number>();
    const distractingAppTotals = new Map<string, number>();
    const distractingDomainTotals = new Map<string, number>();
    const distractionHours = new Map<number, number>();

    let prevForeground: ActivitySegmentDocument | null = null;

    for (const seg of segments) {
      if (seg.isBackgroundAudio) {
        backgroundAudioSeconds += seg.durationSeconds;
        continue;
      }

      if (seg.isIdle || seg.classification === 'idle') {
        idleSeconds += seg.durationSeconds;
        prevForeground = null;
        continue;
      }

      const label = seg.domain ?? seg.appName;
      appTotals.set(label, (appTotals.get(label) ?? 0) + seg.durationSeconds);

      if (seg.classification === 'productive') {
        productiveSeconds += seg.durationSeconds;
        if (seg.durationSeconds > longestProductiveSessionSeconds) {
          longestProductiveSessionSeconds = seg.durationSeconds;
        }
      } else if (seg.classification === 'distracting') {
        distractingSeconds += seg.durationSeconds;
        distractionSessionsCount++;
        if (seg.durationSeconds > longestDistractionSeconds) {
          longestDistractionSeconds = seg.durationSeconds;
        }
        if (seg.domain) {
          distractingDomainTotals.set(
            seg.domain,
            (distractingDomainTotals.get(seg.domain) ?? 0) + seg.durationSeconds,
          );
        } else {
          distractingAppTotals.set(
            seg.appName,
            (distractingAppTotals.get(seg.appName) ?? 0) + seg.durationSeconds,
          );
        }
        const hour = getZonedParts(new Date(seg.startedAt), timezone).hour;
        distractionHours.set(hour, (distractionHours.get(hour) ?? 0) + seg.durationSeconds);
      } else if (seg.classification === 'neutral') {
        neutralSeconds += seg.durationSeconds;
      } else {
        unclassifiedSeconds += seg.durationSeconds;
      }

      if (prevForeground && (prevForeground.domain ?? prevForeground.appName) !== label) {
        totalSwitches++;
        if (
          prevForeground.classification === 'productive' &&
          seg.classification === 'distracting'
        ) {
          productiveToDistractingSwitches++;
        } else if (
          prevForeground.classification === 'distracting' &&
          seg.classification === 'productive'
        ) {
          distractingToProductiveSwitches++;
        }
      }
      prevForeground = seg as unknown as ActivitySegmentDocument;
    }

    // Merge compacted daily rollups for historical days whose raw segments were pruned
    for (const r of rollups) {
      productiveSeconds += r.productiveSeconds ?? 0;
      distractingSeconds += r.distractingSeconds ?? 0;
      neutralSeconds += r.neutralSeconds ?? 0;
      idleSeconds += r.idleSeconds ?? 0;
      unclassifiedSeconds += r.unclassifiedSeconds ?? 0;
      backgroundAudioSeconds += r.backgroundAudioSeconds ?? 0;
      totalSwitches += r.totalSwitches ?? 0;
      distractionSessionsCount += r.distractionSessionsCount ?? 0;
      for (const app of r.topApps ?? []) {
        appTotals.set(app.name, (appTotals.get(app.name) ?? 0) + app.seconds);
      }
    }

    const totalActiveSeconds =
      productiveSeconds + distractingSeconds + neutralSeconds + unclassifiedSeconds;
    const totalTrackedSeconds = totalActiveSeconds + idleSeconds;

    const denominator = includeNeutral
      ? productiveSeconds + distractingSeconds + neutralSeconds
      : productiveSeconds + distractingSeconds;

    const productivityPercentage =
      denominator > 0 ? Math.round((productiveSeconds / denominator) * 1000) / 10 : 0;

    const topKey = (map: Map<string, number>): string | null => {
      let best: string | null = null;
      let max = 0;
      for (const [k, v] of map.entries()) {
        if (v > max) {
          max = v;
          best = k;
        }
      }
      return best;
    };

    let mostCommonDistractionHour: number | null = null;
    let maxHourSec = 0;
    for (const [h, sec] of distractionHours.entries()) {
      if (sec > maxHourSec) {
        maxHourSec = sec;
        mostCommonDistractionHour = h;
      }
    }

    return {
      period,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      timezone,
      scheduledHours: period === 'daily' ? 9 : period === 'weekly' ? 45 : 180,
      totalTrackedSeconds,
      totalActiveSeconds,
      productiveSeconds,
      distractingSeconds,
      neutralSeconds,
      idleSeconds,
      unclassifiedSeconds,
      backgroundAudioSeconds,
      productivityPercentage,
      includeNeutralInProductivity: includeNeutral,
      methodology: includeNeutral
        ? 'Productive ÷ (Productive + Distracting + Neutral) × 100 (excludes idle & unclassified)'
        : 'Productive ÷ (Productive + Distracting) × 100 (excludes idle, neutral & unclassified)',
      totalSwitches,
      productiveToDistractingSwitches,
      distractingToProductiveSwitches,
      distractionSessionsCount,
      averageDistractionSeconds:
        distractionSessionsCount > 0
          ? Math.round(distractingSeconds / distractionSessionsCount)
          : 0,
      longestDistractionSeconds,
      longestProductiveSessionSeconds,
      mostUsedApp: topKey(appTotals),
      mostDistractingApp: topKey(distractingAppTotals),
      mostDistractingWebsite: topKey(distractingDomainTotals),
      mostCommonDistractionHour,
    };
  }

  async getApplicationsBreakdown(userId: string) {
    const userObjId = new Types.ObjectId(userId);
    const segments = await this.segmentModel
      .find({ userId: userObjId, isIdle: false })
      .sort({ startedAt: -1 })
      .limit(2000)
      .lean()
      .exec();

    const byName = new Map<
      string,
      {
        name: string;
        source: 'desktop' | 'browser';
        classification: string;
        totalSeconds: number;
        sessions: number;
        isBackgroundAudio: boolean;
      }
    >();

    for (const s of segments) {
      const key = s.domain ?? s.appName;
      const existing = byName.get(key) ?? {
        name: key,
        source: s.source,
        classification: s.classification,
        totalSeconds: 0,
        sessions: 0,
        isBackgroundAudio: s.isBackgroundAudio,
      };
      existing.totalSeconds += s.durationSeconds;
      existing.sessions += 1;
      byName.set(key, existing);
    }

    return Array.from(byName.values()).sort((a, b) => b.totalSeconds - a.totalSeconds);
  }

  async getDistractionsReport(userId: string) {
    const userObjId = new Types.ObjectId(userId);
    const segments = await this.segmentModel
      .find({
        userId: userObjId,
        classification: 'distracting',
        isIdle: false,
        isBackgroundAudio: false,
      })
      .sort({ startedAt: -1 })
      .limit(200)
      .lean()
      .exec();

    return segments.map((s) => ({
      id: s._id.toString(),
      name: s.domain ?? s.appName,
      source: s.source,
      startedAt: s.startedAt.toISOString(),
      endedAt: s.endedAt.toISOString(),
      durationSeconds: s.durationSeconds,
    }));
  }

  async getUnifiedTimeline(
    userId: string,
    options: {
      date?: string;
      source?: string;
      search?: string;
      page?: number;
      limit?: number;
    } = {},
  ): Promise<{
    items: ActivityEventRecord[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { date: dateStr, source, search } = options;
    const page = Math.max(1, Number(options.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(options.limit ?? 20)));

    const userObjId = new Types.ObjectId(userId);
    const dateFilter: Record<string, Date> = {};
    if (dateStr) {
      // Treat YYYY-MM-DD in Asia/Manila (+08:00) so selected local date matches user expectations
      const start = new Date(`${dateStr}T00:00:00.000+08:00`);
      const end = new Date(`${dateStr}T23:59:59.999+08:00`);
      dateFilter.$gte = start;
      dateFilter.$lte = end;
    }

    const [segments, ghActivities, journalEntries, focusSessions] = await Promise.all([
      !source || source === 'desktop' || source === 'browser'
        ? this.segmentModel
            .find({
              userId: userObjId,
              ...(source ? { source } : {}),
              ...(dateStr ? { startedAt: dateFilter } : {}),
            })
            .sort({ startedAt: -1 })
            .lean()
            .exec()
        : [],
      !source || source === 'github'
        ? this.activityModel
            .find({
              userId: userObjId,
              ...(dateStr ? { occurredAt: dateFilter } : {}),
            })
            .sort({ occurredAt: -1 })
            .lean()
            .exec()
        : [],
      !source || source === 'journal'
        ? this.journalModel
            .find({
              userId: userObjId,
              ...(dateStr ? { date: dateFilter } : {}),
            })
            .sort({ date: -1 })
            .lean()
            .exec()
        : [],
      !source || source === 'focus'
        ? this.focusModel
            .find({
              userId: userObjId,
              ...(dateStr ? { startedAt: dateFilter } : {}),
            })
            .sort({ startedAt: -1 })
            .lean()
            .exec()
        : [],
    ]);

    let events: ActivityEventRecord[] = [
      ...segments.map((s) => ({
        id: s._id.toString(),
        source: s.source,
        type: s.isIdle ? 'idle' : s.isBackgroundAudio ? 'background_audio' : 'usage',
        title: s.domain ?? s.appName,
        subtitle: s.workspaceName
          ? `Workspace: ${s.workspaceName}`
          : s.windowTitle ?? undefined,
        category: s.classification,
        durationSeconds: s.durationSeconds,
        occurredAt: s.startedAt.toISOString(),
      })),
      ...ghActivities.map((a) => ({
        id: a._id.toString(),
        source: a.source,
        type: a.type,
        title: a.title,
        subtitle: a.subtitle,
        category: 'development',
        repositoryName: a.repositoryName,
        url: a.url,
        occurredAt: a.occurredAt.toISOString(),
      })),
      ...journalEntries.map((j) => ({
        id: j._id.toString(),
        source: 'journal' as const,
        type: j.category,
        title: j.title,
        subtitle: j.description.slice(0, 120),
        category: j.category,
        durationSeconds: j.timeSpentMinutes ? j.timeSpentMinutes * 60 : undefined,
        occurredAt: j.date.toISOString(),
      })),
      ...focusSessions.map((f) => ({
        id: f._id.toString(),
        source: 'focus' as const,
        type: f.status,
        title: `Focus: ${f.title}`,
        subtitle: `${f.targetMinutes}m target (${f.completionPercentage}% complete)`,
        category: 'productive',
        durationSeconds: f.actualProductiveSeconds,
        occurredAt: f.startedAt.toISOString(),
      })),
    ];

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      events = events.filter(
        (ev) =>
          ev.title.toLowerCase().includes(q) ||
          (ev.subtitle ?? '').toLowerCase().includes(q) ||
          (ev.repositoryName ?? '').toLowerCase().includes(q) ||
          ev.source.toLowerCase().includes(q),
      );
    }

    events.sort(
      (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
    );

    const total = events.length;
    const startIdx = (page - 1) * limit;
    const paged = events.slice(startIdx, startIdx + limit);

    return {
      items: paged,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  // --- Focus Sessions ---
  async createFocusSession(
    userId: string,
    dto: { title: string; projectId?: string; targetMinutes?: number; breakMinutes?: number },
  ) {
    const doc = await this.focusModel.create({
      userId: new Types.ObjectId(userId),
      title: dto.title,
      projectId: dto.projectId && Types.ObjectId.isValid(dto.projectId)
        ? new Types.ObjectId(dto.projectId)
        : undefined,
      targetMinutes: dto.targetMinutes ?? 50,
      breakMinutes: dto.breakMinutes ?? 10,
      status: 'active',
      startedAt: new Date(),
    });
    return this.mapFocus(doc);
  }

  async updateFocusSession(
    userId: string,
    id: string,
    dto: {
      status?: 'active' | 'paused' | 'completed' | 'cancelled';
      actualProductiveSeconds?: number;
      distractionSeconds?: number;
      idleSeconds?: number;
      interruptionsCount?: number;
    },
  ) {
    const doc = await this.focusModel.findOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    if (!doc) throw new NotFoundException('Focus session not found');

    if (dto.status) doc.status = dto.status;
    if (dto.actualProductiveSeconds !== undefined) {
      doc.actualProductiveSeconds = dto.actualProductiveSeconds;
    }
    if (dto.distractionSeconds !== undefined) {
      doc.distractionSeconds = dto.distractionSeconds;
    }
    if (dto.idleSeconds !== undefined) doc.idleSeconds = dto.idleSeconds;
    if (dto.interruptionsCount !== undefined) {
      doc.interruptionsCount = dto.interruptionsCount;
    }
    if (dto.status === 'completed' || dto.status === 'cancelled') {
      doc.endedAt = new Date();
    }
    const targetSec = doc.targetMinutes * 60;
    doc.completionPercentage =
      targetSec > 0
        ? Math.min(100, Math.round((doc.actualProductiveSeconds / targetSec) * 100))
        : 0;

    await doc.save();
    return this.mapFocus(doc);
  }

  async listFocusSessions(userId: string) {
    const items = await this.focusModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ startedAt: -1 })
      .limit(50)
      .exec();
    return items.map((d) => this.mapFocus(d));
  }

  private mapFocus(doc: FocusSessionDocument) {
    return {
      id: doc._id.toString(),
      title: doc.title,
      projectId: doc.projectId ? doc.projectId.toString() : null,
      targetMinutes: doc.targetMinutes,
      breakMinutes: doc.breakMinutes,
      status: doc.status,
      startedAt: doc.startedAt.toISOString(),
      endedAt: doc.endedAt ? doc.endedAt.toISOString() : null,
      actualProductiveSeconds: doc.actualProductiveSeconds,
      distractionSeconds: doc.distractionSeconds,
      idleSeconds: doc.idleSeconds,
      interruptionsCount: doc.interruptionsCount,
      completionPercentage: doc.completionPercentage,
    };
  }

  /**
   * Computes high-signal productivity insights over the trailing 7 days vs prior 7 days:
   * Focus Score (0-100), deep-work blocks (>=25m), context switches, productive streak,
   * 24h best-hours heatmap in user's local timezone, week-over-week delta, and a
   * privacy-safe weekly digest generated strictly from aggregated totals.
   */
  async getProductivityInsights(userId: string, now: Date = new Date()) {
    const userObjId = new Types.ObjectId(userId);
    const prefs = await this.preferenceModel.findOne({ userId: userObjId }).lean().exec();
    const timezone = safeTimeZone(prefs?.timezone, DEFAULT_TIMEZONE);

    const sevenDaysAgo = new Date(now.getTime() - 7 * 86_400_000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 86_400_000);

    const rawSegments = await this.segmentModel
      .find({
        userId: userObjId,
        startedAt: { $lt: now },
        endedAt: { $gt: fourteenDaysAgo },
      })
      .sort({ startedAt: 1 })
      .lean()
      .exec();

    const clipped14d = clipSegmentsToBounds(rawSegments, fourteenDaysAgo, now);
    const { foreground: resolvedAll } = resolveForegroundOverlaps(clipped14d);

    const currentSegs = clipSegmentsToBounds(resolvedAll, sevenDaysAgo, now);
    const prevSegs = clipSegmentsToBounds(resolvedAll, fourteenDaysAgo, sevenDaysAgo);

    let trackedProductiveSec = 0;
    let manualProductiveSec = 0;
    let currentDistractingSec = 0;
    let trackedActiveSec = 0;
    let contextSwitches = 0;
    let deepWorkBlocksCount = 0;
    let deepWorkSeconds = 0;

    const hourly = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      productiveMinutes: 0,
      distractingMinutes: 0,
    }));
    const dailyTrackedProductive = new Map<string, number>();

    let prevLabel: string | null = null;
    let contiguousProdSec = 0;

    const flushDeepWork = () => {
      if (contiguousProdSec >= 25 * 60) {
        deepWorkBlocksCount++;
        deepWorkSeconds += contiguousProdSec;
      }
      contiguousProdSec = 0;
    };

    for (const seg of currentSegs) {
      if (seg.isBackgroundAudio) continue;
      if (seg.isIdle || seg.classification === 'idle') {
        flushDeepWork();
        prevLabel = null;
        continue;
      }

      const dur = seg.durationSeconds ?? 0;
      const zoned = getZonedParts(new Date(seg.startedAt), timezone);
      const dayKey = formatDateKeyInTimeZone(new Date(seg.startedAt), timezone);

      // Manual entries are tracked separately and excluded from Focus Score & streaks
      if (seg.isManual) {
        if (seg.classification === 'productive') {
          manualProductiveSec += dur;
          hourly[zoned.hour].productiveMinutes += Math.round(dur / 60);
        }
        continue;
      }

      trackedActiveSec += dur;
      const label = seg.domain ?? seg.appName;
      if (prevLabel && prevLabel !== label) contextSwitches++;
      prevLabel = label;

      if (seg.classification === 'productive') {
        trackedProductiveSec += dur;
        contiguousProdSec += dur;
        hourly[zoned.hour].productiveMinutes += Math.round(dur / 60);
        dailyTrackedProductive.set(dayKey, (dailyTrackedProductive.get(dayKey) ?? 0) + dur);
      } else {
        flushDeepWork();
        if (seg.classification === 'distracting') {
          currentDistractingSec += dur;
          hourly[zoned.hour].distractingMinutes += Math.round(dur / 60);
        }
      }
    }
    flushDeepWork();

    let prevProductiveSec = 0;
    for (const seg of prevSegs) {
      if (
        !seg.isBackgroundAudio &&
        !seg.isIdle &&
        !seg.isManual &&
        seg.classification === 'productive'
      ) {
        prevProductiveSec += seg.durationSeconds ?? 0;
      }
    }

    // Productive streak: consecutive local days with >=30m TRACKED productive time
    let currentStreakDays = 0;
    for (let i = 0; i < 7; i++) {
      const checkDate = new Date(now.getTime() - i * 86_400_000);
      const key = formatDateKeyInTimeZone(checkDate, timezone);
      const secs = dailyTrackedProductive.get(key) ?? 0;
      if (secs >= 30 * 60) {
        currentStreakDays++;
      } else if (i > 0) {
        break;
      }
    }

    const focusResult = computeFocusScoreV1({
      trackedProductiveSeconds: trackedProductiveSec,
      trackedActiveSeconds: trackedActiveSec,
      deepWorkBlocksCount,
      contextSwitches,
    });
    const focusScore = focusResult.score;

    const currentProdMin = Math.round(trackedProductiveSec / 60);
    const manualProdMin = Math.round(manualProductiveSec / 60);
    const prevProdMin = Math.round(prevProductiveSec / 60);
    const deltaPercent =
      prevProdMin > 0
        ? Math.round(((currentProdMin - prevProdMin) / prevProdMin) * 100)
        : currentProdMin > 0
          ? 100
          : 0;

    const bestHour = hourly.reduce(
      (best, h) => (h.productiveMinutes > best.productiveMinutes ? h : best),
      hourly[0],
    );

    const weeklyDigestSummary =
      trackedActiveSec === 0
        ? 'No desktop or browser activity recorded in the last 7 days. Keep the Electron Companion running during scheduled hours to unlock Focus Score and peak-hour insights.'
        : `Focus Score ${focusScore}/100 (${FOCUS_SCORE_VERSION}) across ${Math.round(currentProdMin / 60)}h ${currentProdMin % 60}m of tracked productive time (${deltaPercent >= 0 ? '+' : ''}${deltaPercent}% vs prior week), ${deepWorkBlocksCount} deep-work block(s), and peak focus around ${String(bestHour.hour).padStart(2, '0')}:00 ${timezone}.`;

    return {
      timezone,
      focusScore,
      focusScoreVersion: focusResult.version,
      focusScoreComponents: focusResult.components,
      manualProductiveMinutes: manualProdMin,
      deepWorkBlocksCount,
      deepWorkMinutes: Math.round(deepWorkSeconds / 60),
      contextSwitches,
      currentStreakDays,
      weekOverWeek: {
        currentProductiveMinutes: currentProdMin,
        previousProductiveMinutes: prevProdMin,
        deltaPercent,
      },
      distractingMinutes: Math.round(currentDistractingSec / 60),
      bestHour: bestHour.productiveMinutes > 0 ? bestHour.hour : null,
      bestHoursHeatmap: hourly,
      weeklyDigestSummary,
    };
  }
}
