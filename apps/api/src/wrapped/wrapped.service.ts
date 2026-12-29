import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { InsightItem, WeeklyRecapRecord, WrappedReportRecord } from '@devtrack/shared-types';
import {
  DEFAULT_TIMEZONE,
  formatDateKeyInTimeZone,
  getWeekBoundsInTimeZone,
  getZonedParts,
  safeTimeZone,
  zonedWallTimeToUtc,
} from '@devtrack/shared-utils';
import { randomBytes } from 'crypto';
import { Model, Types } from 'mongoose';
import { sha256Hex } from '../common/crypto.util';
import {
  ActivitySegment,
  ActivitySegmentDocument,
  Commit,
  CommitDocument,
  FocusSession,
  FocusSessionDocument,
  Issue,
  IssueDocument,
  JournalEntry,
  JournalEntryDocument,
  MonthlyReport,
  MonthlyReportDocument,
  Project,
  ProjectDocument,
  PullRequest,
  PullRequestDocument,
  Repository,
  RepositoryDocument,
  Review,
  ReviewDocument,
  Technology,
  TechnologyDocument,
  UserPreference,
  UserPreferenceDocument,
  WrappedShareLink,
  WrappedShareLinkDocument,
  YearlyReport,
  YearlyReportDocument,
} from '../schemas';

export function sanitizeWrappedForPublicShare(
  snapshot: WrappedReportRecord,
  maskPrivateRepos = true,
): WrappedReportRecord {
  const privateMap = new Map<string, string>();
  let privateIdx = 1;

  const topRepositories = (snapshot.developerHighlights?.topRepositories ?? []).map((repo) => {
    if (maskPrivateRepos && repo.visibility === 'private') {
      const alias = privateMap.get(repo.name) ?? `Private Repo #${privateIdx++}`;
      privateMap.set(repo.name, alias);
      return { name: alias, commits: repo.commits, visibility: 'private' as const };
    }
    return {
      name: repo.name,
      commits: repo.commits,
      visibility: repo.visibility ?? ('public' as const),
    };
  });

  let mostActiveRepository = snapshot.developerHighlights?.mostActiveRepository ?? null;
  if (maskPrivateRepos && mostActiveRepository && privateMap.has(mostActiveRepository)) {
    mostActiveRepository = privateMap.get(mostActiveRepository)!;
  }

  const maskText = (text: string): string => {
    if (!maskPrivateRepos || privateMap.size === 0) return text;
    let out = text;
    for (const [realName, alias] of privateMap.entries()) {
      if (realName) {
        out = out.split(realName).join(alias);
      }
    }
    return out;
  };

  return {
    id: snapshot.id,
    periodType: snapshot.periodType,
    year: snapshot.year,
    month: snapshot.month,
    label: snapshot.label,
    generatedAt: snapshot.generatedAt,
    snapshotLocked: Boolean(snapshot.snapshotLocked),
    githubHighlights: { ...snapshot.githubHighlights },
    productivityHighlights: { ...snapshot.productivityHighlights },
    developerHighlights: {
      mostUsedLanguage: snapshot.developerHighlights?.mostUsedLanguage ?? null,
      mostExploredTechnology: snapshot.developerHighlights?.mostExploredTechnology ?? null,
      mostActiveRepository,
      topRepositories,
      mostActiveProject: maskPrivateRepos ? null : (snapshot.developerHighlights?.mostActiveProject ?? null),
      projectsStarted: snapshot.developerHighlights?.projectsStarted ?? 0,
      projectsCompleted: snapshot.developerHighlights?.projectsCompleted ?? 0,
      technologiesExplored: [...(snapshot.developerHighlights?.technologiesExplored ?? [])],
      journalEntriesCount: snapshot.developerHighlights?.journalEntriesCount ?? 0,
    },
    comparisons: { ...snapshot.comparisons },
    milestones: (snapshot.milestones ?? []).map((m) => ({
      ...m,
      title: maskText(m.title),
    })),
    insights: (snapshot.insights ?? []).map((ins) => ({
      ...ins,
      title: maskText(ins.title),
      description: maskText(ins.description),
    })),
  };
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

@Injectable()
export class WrappedService {
  constructor(
    @InjectModel(MonthlyReport.name)
    private readonly monthlyModel: Model<MonthlyReportDocument>,
    @InjectModel(YearlyReport.name)
    private readonly yearlyModel: Model<YearlyReportDocument>,
    @InjectModel(Repository.name) private readonly repoModel: Model<RepositoryDocument>,
    @InjectModel(Commit.name) private readonly commitModel: Model<CommitDocument>,
    @InjectModel(Issue.name) private readonly issueModel: Model<IssueDocument>,
    @InjectModel(PullRequest.name) private readonly prModel: Model<PullRequestDocument>,
    @InjectModel(Review.name) private readonly reviewModel: Model<ReviewDocument>,
    @InjectModel(ActivitySegment.name)
    private readonly segmentModel: Model<ActivitySegmentDocument>,
    @InjectModel(FocusSession.name)
    private readonly focusModel: Model<FocusSessionDocument>,
    @InjectModel(Project.name) private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(JournalEntry.name)
    private readonly journalModel: Model<JournalEntryDocument>,
    @InjectModel(Technology.name) private readonly techModel: Model<TechnologyDocument>,
    @Optional()
    @InjectModel(WrappedShareLink.name)
    private readonly shareLinkModel?: Model<WrappedShareLinkDocument>,
    @Optional()
    @InjectModel(UserPreference.name)
    private readonly prefModel?: Model<UserPreferenceDocument>,
  ) {}

  private async resolveUserTimeZone(userObjId: Types.ObjectId): Promise<string> {
    if (!this.prefModel) return DEFAULT_TIMEZONE;
    const pref = await this.prefModel
      .findOne({ userId: userObjId })
      .lean()
      .exec();
    return safeTimeZone(pref?.timezone, DEFAULT_TIMEZONE);
  }

  private getYearBoundsInTimeZone(year: number, timeZone: string): { start: Date; end: Date } {
    const start = zonedWallTimeToUtc(year, 1, 1, 0, 0, 0, timeZone);
    const nextStart = zonedWallTimeToUtc(year + 1, 1, 1, 0, 0, 0, timeZone);
    return { start, end: new Date(nextStart.getTime() - 1) };
  }

  private getMonthBoundsForYearMonth(
    year: number,
    month: number,
    timeZone: string,
  ): { start: Date; end: Date } {
    const start = zonedWallTimeToUtc(year, month, 1, 0, 0, 0, timeZone);
    const nextYear = month === 12 ? year + 1 : year;
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextStart = zonedWallTimeToUtc(nextYear, nextMonth, 1, 0, 0, 0, timeZone);
    return { start, end: new Date(nextStart.getTime() - 1) };
  }

  private async hasLateSyncedData(
    userObjId: Types.ObjectId,
    periodStart: Date,
    periodEnd: Date,
    snapshotGeneratedAt?: Date | string,
  ): Promise<boolean> {
    if (!snapshotGeneratedAt) return false;
    const cutoff = new Date(snapshotGeneratedAt);
    if (Number.isNaN(cutoff.getTime())) return false;

    const checks: Array<Promise<unknown>> = [];
    if (typeof this.commitModel?.exists === 'function') {
      checks.push(
        this.commitModel
          .exists({
            userId: userObjId,
            committedAt: { $gte: periodStart, $lte: periodEnd },
            createdAt: { $gt: cutoff },
          })
          .exec(),
      );
    }
    if (typeof this.segmentModel?.exists === 'function') {
      checks.push(
        this.segmentModel
          .exists({
            userId: userObjId,
            startedAt: { $lt: periodEnd },
            endedAt: { $gt: periodStart },
            softDeletedAt: null,
            createdAt: { $gt: cutoff },
          })
          .exec(),
      );
    }
    if (checks.length === 0) return false;
    const results = await Promise.all(checks);
    return results.some(Boolean);
  }

  async getOrGenerateMonthly(
    userId: string,
    year: number,
    month: number,
    forceRegenerate = false,
  ): Promise<WrappedReportRecord> {
    const userObjId = new Types.ObjectId(userId);
    const timezone = await this.resolveUserTimeZone(userObjId);
    const { start, end } = this.getMonthBoundsForYearMonth(year, month, timezone);

    const existing = await this.monthlyModel
      .findOne({ userId: userObjId, year, month })
      .lean()
      .exec();

    const existingSnap = existing?.snapshot as unknown as WrappedReportRecord | undefined;
    const needsSchemaUpgrade =
      existingSnap?.developerHighlights?.mostActiveRepository === 'Private Repository' ||
      existingSnap?.developerHighlights?.topRepositories === undefined;

    if (existing && !needsSchemaUpgrade) {
      const generatedAt =
        existing.snapshotGeneratedAt ??
        (existingSnap?.generatedAt ? new Date(existingSnap.generatedAt) : undefined);
      const hasLateData = existing.snapshotLocked
        ? await this.hasLateSyncedData(userObjId, start, end, generatedAt)
        : false;

      const allowRegenerate = forceRegenerate && (!existing.snapshotLocked || hasLateData);
      if (!allowRegenerate) {
        return {
          ...existingSnap!,
          id: existing._id.toString(),
          hasLateData,
          revision: existing.revision ?? 1,
        };
      }
    }

    const prevYear = month === 1 ? year - 1 : year;
    const prevMonth = month === 1 ? 12 : month - 1;
    const { start: prevStart, end: prevEnd } = this.getMonthBoundsForYearMonth(
      prevYear,
      prevMonth,
      timezone,
    );

    const label = `${MONTH_NAMES[month - 1] ?? `Month ${month}`} ${year}`;
    const report = await this.buildReportSnapshot(
      userId,
      'monthly',
      year,
      month,
      label,
      start,
      end,
      prevStart,
      prevEnd,
      timezone,
    );

    const nowLocal = getZonedParts(new Date(), timezone);
    const isPastMonth =
      year < nowLocal.year ||
      (year === nowLocal.year && month < nowLocal.month);
    const nextRevision = existing ? (existing.revision ?? 1) + 1 : 1;
    const snapshotGeneratedAt = new Date();

    const saved = await this.monthlyModel.findOneAndUpdate(
      { userId: userObjId, year, month },
      {
        $set: {
          userId: userObjId,
          year,
          month,
          label,
          snapshotLocked: isPastMonth,
          snapshotGeneratedAt,
          revision: nextRevision,
          snapshot: {
            ...report,
            snapshotLocked: isPastMonth,
            hasLateData: false,
            revision: nextRevision,
          },
        },
      },
      { upsert: true, new: true },
    );

    return {
      ...(saved.snapshot as unknown as WrappedReportRecord),
      id: saved._id.toString(),
      hasLateData: false,
      revision: nextRevision,
    };
  }

  async getOrGenerateYearly(
    userId: string,
    year: number,
    forceRegenerate = false,
  ): Promise<WrappedReportRecord> {
    const userObjId = new Types.ObjectId(userId);
    const timezone = await this.resolveUserTimeZone(userObjId);
    const { start, end } = this.getYearBoundsInTimeZone(year, timezone);

    const existing = await this.yearlyModel
      .findOne({ userId: userObjId, year })
      .lean()
      .exec();

    const existingSnap = existing?.snapshot as unknown as WrappedReportRecord | undefined;
    const needsSchemaUpgrade =
      existingSnap?.developerHighlights?.mostActiveRepository === 'Private Repository' ||
      existingSnap?.developerHighlights?.topRepositories === undefined;

    if (existing && !needsSchemaUpgrade) {
      const generatedAt =
        existing.snapshotGeneratedAt ??
        (existingSnap?.generatedAt ? new Date(existingSnap.generatedAt) : undefined);
      const hasLateData = existing.snapshotLocked
        ? await this.hasLateSyncedData(userObjId, start, end, generatedAt)
        : false;

      const allowRegenerate = forceRegenerate && (!existing.snapshotLocked || hasLateData);
      if (!allowRegenerate) {
        return {
          ...existingSnap!,
          id: existing._id.toString(),
          hasLateData,
          revision: existing.revision ?? 1,
        };
      }
    }

    const { start: prevStart, end: prevEnd } = this.getYearBoundsInTimeZone(year - 1, timezone);

    const label = `${year} Developer Wrapped`;
    const report = await this.buildReportSnapshot(
      userId,
      'yearly',
      year,
      undefined,
      label,
      start,
      end,
      prevStart,
      prevEnd,
      timezone,
    );

    const nowLocal = getZonedParts(new Date(), timezone);
    const isPastYear = year < nowLocal.year;
    const nextRevision = existing ? (existing.revision ?? 1) + 1 : 1;
    const snapshotGeneratedAt = new Date();

    const saved = await this.yearlyModel.findOneAndUpdate(
      { userId: userObjId, year },
      {
        $set: {
          userId: userObjId,
          year,
          label,
          snapshotLocked: isPastYear,
          snapshotGeneratedAt,
          revision: nextRevision,
          snapshot: {
            ...report,
            snapshotLocked: isPastYear,
            hasLateData: false,
            revision: nextRevision,
          },
        },
      },
      { upsert: true, new: true },
    );

    return {
      ...(saved.snapshot as unknown as WrappedReportRecord),
      id: saved._id.toString(),
      hasLateData: false,
      revision: nextRevision,
    };
  }

  async getById(userId: string, id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Wrapped report not found');
    const userObjId = new Types.ObjectId(userId);
    const reportId = new Types.ObjectId(id);

    const monthly = await this.monthlyModel
      .findOne({ _id: reportId, userId: userObjId })
      .lean()
      .exec();
    if (monthly) return { ...(monthly.snapshot as object), id: monthly._id.toString() };

    const yearly = await this.yearlyModel
      .findOne({ _id: reportId, userId: userObjId })
      .lean()
      .exec();
    if (yearly) return { ...(yearly.snapshot as object), id: yearly._id.toString() };

    throw new NotFoundException('Wrapped report not found');
  }

  async getInsights(userId: string): Promise<InsightItem[]> {
    const timezone = await this.resolveUserTimeZone(new Types.ObjectId(userId));
    const nowLocal = getZonedParts(new Date(), timezone);
    const report = await this.getOrGenerateMonthly(
      userId,
      nowLocal.year,
      nowLocal.month,
      true,
    );
    return report.insights;
  }

  async getWeeklyRecap(
    userId: string,
    rawWeekOffset = 0,
    now: Date = new Date(),
  ): Promise<WeeklyRecapRecord> {
    const userObjId = new Types.ObjectId(userId);
    const weekOffset = Math.min(0, Math.max(-52, Math.trunc(Number(rawWeekOffset) || 0)));

    const pref = this.prefModel
      ? await this.prefModel
          .findOne({ userId: userObjId })
          .lean()
          .exec()
      : null;

    const timezone = safeTimeZone(pref?.timezone, DEFAULT_TIMEZONE);
    const weekStartsOn = (pref?.weekStartsOn === 0 ? 0 : 1) as 0 | 1;

    const anchor = new Date(now.getTime() + weekOffset * 7 * 86_400_000);
    const { start, end, startDateKey, endDateKey } = getWeekBoundsInTimeZone(
      anchor,
      timezone,
      weekStartsOn,
    );
    const prevAnchor = new Date(start.getTime() - 12 * 3600_000);
    const { start: prevStart, end: prevEnd } = getWeekBoundsInTimeZone(
      prevAnchor,
      timezone,
      weekStartsOn,
    );

    const [
      commits,
      prevCommitsCount,
      prsMerged,
      prevPrsMerged,
      reviewsCompleted,
      segments,
      prevSegments,
      focusSessionsCompleted,
      journalEntriesCount,
    ] = await Promise.all([
      this.commitModel
        .find({ userId: userObjId, committedAt: { $gte: start, $lte: end } })
        .lean()
        .exec(),
      this.commitModel.countDocuments({
        userId: userObjId,
        committedAt: { $gte: prevStart, $lte: prevEnd },
      }),
      this.prModel.countDocuments({
        userId: userObjId,
        status: 'merged',
        mergedAt: { $gte: start, $lte: end },
      }),
      this.prModel.countDocuments({
        userId: userObjId,
        status: 'merged',
        mergedAt: { $gte: prevStart, $lte: prevEnd },
      }),
      this.reviewModel.countDocuments({
        userId: userObjId,
        submittedAt: { $gte: start, $lte: end },
      }),
      this.segmentModel
        .find({
          userId: userObjId,
          softDeletedAt: null,
          startedAt: { $gte: start, $lte: end },
        })
        .lean()
        .exec(),
      this.segmentModel
        .find({
          userId: userObjId,
          softDeletedAt: null,
          startedAt: { $gte: prevStart, $lte: prevEnd },
        })
        .lean()
        .exec(),
      this.focusModel.countDocuments({
        userId: userObjId,
        status: 'completed',
        startedAt: { $gte: start, $lte: end },
      }),
      this.journalModel.countDocuments({
        userId: userObjId,
        date: { $gte: start, $lte: end },
      }),
    ]);

    // Build 7 consecutive local day buckets starting from startDateKey
    const dayMap = new Map<
      string,
      { commits: number; prodSec: number; distSec: number }
    >();
    const [sy, sm, sd] = startDateKey.split('-').map(Number);
    const orderedKeys: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(Date.UTC(sy, sm - 1, sd + i));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      orderedKeys.push(key);
      dayMap.set(key, { commits: 0, prodSec: 0, distSec: 0 });
    }

    const repoCounts = new Map<string, number>();
    const activeDaySet = new Set<string>();
    for (const c of commits) {
      const dk = formatDateKeyInTimeZone(new Date(c.committedAt), timezone);
      activeDaySet.add(dk);
      const bucket = dayMap.get(dk);
      if (bucket) bucket.commits++;
      repoCounts.set(c.repositoryName, (repoCounts.get(c.repositoryName) ?? 0) + 1);
    }

    let trackedProdSec = 0;
    let manualProdSec = 0;
    let distSec = 0;
    const appSecs = new Map<string, number>();

    for (const seg of segments) {
      if (seg.isBackgroundAudio || seg.isIdle || seg.classification === 'idle') continue;
      const dur = seg.durationSeconds ?? 0;
      const dk = formatDateKeyInTimeZone(new Date(seg.startedAt), timezone);
      const bucket = dayMap.get(dk);

      if (seg.classification === 'productive') {
        if (seg.isManual) manualProdSec += dur;
        else trackedProdSec += dur;
        if (bucket) bucket.prodSec += dur;
      } else if (seg.classification === 'distracting') {
        distSec += dur;
        if (bucket) bucket.distSec += dur;
      }

      const appLabel = seg.domain ?? seg.appName;
      appSecs.set(appLabel, (appSecs.get(appLabel) ?? 0) + dur);
    }

    let prevProdSec = 0;
    for (const seg of prevSegments) {
      if (seg.isBackgroundAudio || seg.isIdle || seg.classification === 'idle') continue;
      if (seg.classification === 'productive') prevProdSec += seg.durationSeconds ?? 0;
    }

    const pct = (curr: number, prev: number): number | null =>
      prev > 0 ? Math.round(((curr - prev) / prev) * 100) : null;

    const totalProdSec = trackedProdSec + manualProdSec;
    const topRepositories = Array.from(repoCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, commitCount]) => ({ name, commits: commitCount }));
    const topApps = Array.from(appSecs.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, seconds]) => ({ name, minutes: Math.round(seconds / 60) }));

    const highlights: string[] = [];
    if (commits.length > 0) {
      highlights.push(
        `Shipped ${commits.length} commit(s) across ${activeDaySet.size} active day(s)${topRepositories[0] ? `, led by ${topRepositories[0].name}` : ''}.`,
      );
    }
    if (prsMerged > 0 || reviewsCompleted > 0) {
      highlights.push(
        `Merged ${prsMerged} pull request(s) and completed ${reviewsCompleted} code review(s).`,
      );
    }
    if (totalProdSec > 0) {
      highlights.push(
        `Logged ${(trackedProdSec / 3600).toFixed(1)}h tracked productive time${manualProdSec > 0 ? ` (+ ${(manualProdSec / 3600).toFixed(1)}h manual)` : ''}.`,
      );
    }
    if (focusSessionsCompleted > 0) {
      highlights.push(`Completed ${focusSessionsCompleted} focus session(s).`);
    }

    return {
      weekOffset,
      startDateKey,
      endDateKey,
      timezone,
      weekStartsOn,
      github: {
        commits: commits.length,
        pullRequestsMerged: prsMerged,
        reviewsCompleted,
        activeDays: activeDaySet.size,
      },
      productivity: {
        trackedProductiveHours: Math.round((trackedProdSec / 3600) * 10) / 10,
        manualProductiveHours: Math.round((manualProdSec / 3600) * 10) / 10,
        distractingHours: Math.round((distSec / 3600) * 10) / 10,
        focusSessionsCompleted,
        journalEntriesCount,
      },
      deltas: {
        commitsPercent: pct(commits.length, prevCommitsCount),
        productivePercent: pct(totalProdSec, prevProdSec),
        prsMergedPercent: pct(prsMerged, prevPrsMerged),
      },
      dailyBreakdown: orderedKeys.map((dateKey) => {
        const b = dayMap.get(dateKey)!;
        return {
          dateKey,
          commits: b.commits,
          productiveMinutes: Math.round(b.prodSec / 60),
          distractingMinutes: Math.round(b.distSec / 60),
        };
      }),
      topRepositories,
      topApps,
      highlights,
    };
  }

  async createShareLink(
    userId: string,
    opts: {
      reportId: string;
      periodType: 'monthly' | 'yearly';
      maskPrivateRepos?: boolean;
      expiresInDays?: number;
    },
  ) {
    if (!this.shareLinkModel) {
      throw new BadRequestException('Share links are not enabled');
    }
    if (!opts.reportId || !Types.ObjectId.isValid(opts.reportId)) {
      throw new BadRequestException('Valid reportId is required');
    }

    await this.getById(userId, opts.reportId);

    const rawDays = Number(opts.expiresInDays ?? 14);
    const days = Math.min(
      90,
      Math.max(1, Math.round(Number.isFinite(rawDays) ? rawDays : 14)),
    );
    const expiresAt = new Date(Date.now() + days * 86_400_000);
    const rawToken = `dt_wrap_${randomBytes(24).toString('base64url')}`;
    const tokenHash = sha256Hex(rawToken);
    const maskPrivateRepos = opts.maskPrivateRepos !== false;

    const created = await this.shareLinkModel.create({
      userId: new Types.ObjectId(userId),
      reportId: opts.reportId,
      periodType: opts.periodType === 'yearly' ? 'yearly' : 'monthly',
      tokenHash,
      maskPrivateRepos,
      expiresAt,
      revokedAt: null,
      viewsCount: 0,
    });

    return {
      shareId: created._id.toString(),
      token: rawToken,
      reportId: created.reportId,
      periodType: created.periodType,
      maskPrivateRepos: created.maskPrivateRepos,
      expiresAt: created.expiresAt.toISOString(),
    };
  }

  async listShareLinks(userId: string) {
    if (!this.shareLinkModel) return [];
    const docs = await this.shareLinkModel
      .find({
        userId: new Types.ObjectId(userId),
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      })
      .sort({ createdAt: -1 })
      .limit(25)
      .lean()
      .exec();

    return docs.map((d) => ({
      shareId: d._id.toString(),
      reportId: d.reportId,
      periodType: d.periodType,
      maskPrivateRepos: d.maskPrivateRepos,
      expiresAt: d.expiresAt.toISOString(),
      viewsCount: d.viewsCount ?? 0,
      createdAt: d.createdAt.toISOString(),
    }));
  }

  async revokeShareLink(userId: string, shareId: string) {
    if (!this.shareLinkModel) throw new NotFoundException('Share link not found');
    if (!Types.ObjectId.isValid(shareId)) throw new NotFoundException('Share link not found');
    const updated = await this.shareLinkModel.findOneAndUpdate(
      { _id: new Types.ObjectId(shareId), userId: new Types.ObjectId(userId), revokedAt: null },
      { $set: { revokedAt: new Date() } },
      { new: true },
    );
    if (!updated) throw new NotFoundException('Share link not found');
    return { revoked: true, shareId };
  }

  async getPublicWrappedByToken(token: string) {
    if (!this.shareLinkModel || !token || !token.startsWith('dt_wrap_')) {
      throw new NotFoundException('Wrapped share link not found or expired');
    }
    const tokenHash = sha256Hex(token.trim());
    const link = await this.shareLinkModel
      .findOneAndUpdate(
        {
          tokenHash,
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        },
        { $inc: { viewsCount: 1 } },
        { new: true },
      )
      .lean()
      .exec();

    if (!link) {
      throw new NotFoundException('Wrapped share link not found or expired');
    }

    const reportObjId = new Types.ObjectId(link.reportId);
    const rawDoc =
      link.periodType === 'yearly'
        ? await this.yearlyModel.findOne({ _id: reportObjId, userId: link.userId }).lean().exec()
        : await this.monthlyModel.findOne({ _id: reportObjId, userId: link.userId }).lean().exec();

    if (!rawDoc) {
      throw new NotFoundException('Shared Wrapped report no longer exists');
    }

    const rawSnapshot = {
      ...(rawDoc.snapshot as unknown as WrappedReportRecord),
      id: rawDoc._id.toString(),
    };
    const sanitized = sanitizeWrappedForPublicShare(rawSnapshot, link.maskPrivateRepos);

    return {
      report: sanitized,
      periodType: link.periodType,
      maskPrivateRepos: link.maskPrivateRepos,
      expiresAt: link.expiresAt.toISOString(),
      viewsCount: link.viewsCount ?? 1,
    };
  }

  private async buildReportSnapshot(
    userId: string,
    periodType: 'monthly' | 'yearly',
    year: number,
    month: number | undefined,
    label: string,
    start: Date,
    end: Date,
    prevStart: Date,
    prevEnd: Date,
    timezone: string = DEFAULT_TIMEZONE,
  ): Promise<WrappedReportRecord> {
    const userObjId = new Types.ObjectId(userId);

    const [
      repos,
      commits,
      prevCommitsCount,
      issues,
      prs,
      prevPrsCount,
      reviewsCount,
      segments,
      prevSegments,
      focusSessions,
      projects,
      journals,
      technologies,
    ] = await Promise.all([
      this.repoModel.find({ userId: userObjId }).lean().exec(),
      this.commitModel
        .find({ userId: userObjId, committedAt: { $gte: start, $lte: end } })
        .sort({ committedAt: 1 })
        .lean()
        .exec(),
      this.commitModel.countDocuments({
        userId: userObjId,
        committedAt: { $gte: prevStart, $lte: prevEnd },
      }),
      this.issueModel
        .find({ userId: userObjId, openedAt: { $gte: start, $lte: end } })
        .lean()
        .exec(),
      this.prModel
        .find({ userId: userObjId, openedAt: { $gte: start, $lte: end } })
        .lean()
        .exec(),
      this.prModel.countDocuments({
        userId: userObjId,
        openedAt: { $gte: prevStart, $lte: prevEnd },
      }),
      this.reviewModel.countDocuments({
        userId: userObjId,
        submittedAt: { $gte: start, $lte: end },
      }),
      this.segmentModel
        .find({ userId: userObjId, softDeletedAt: null, startedAt: { $gte: start, $lte: end } })
        .lean()
        .exec(),
      this.segmentModel
        .find({ userId: userObjId, softDeletedAt: null, startedAt: { $gte: prevStart, $lte: prevEnd } })
        .lean()
        .exec(),
      this.focusModel
        .find({ userId: userObjId, startedAt: { $gte: start, $lte: end } })
        .lean()
        .exec(),
      this.projectModel.find({ userId: userObjId }).lean().exec(),
      this.journalModel
        .find({ userId: userObjId, date: { $gte: start, $lte: end } })
        .lean()
        .exec(),
      this.techModel
        .find({ userId: userObjId })
        .sort({ usageCount: -1 })
        .lean()
        .exec(),
    ]);

    const repoCommitCounts = new Map<string, number>();
    const activeDaySet = new Set<string>();
    for (const c of commits) {
      repoCommitCounts.set(
        c.repositoryName,
        (repoCommitCounts.get(c.repositoryName) ?? 0) + 1,
      );
      activeDaySet.add(formatDateKeyInTimeZone(c.committedAt, timezone));
    }

    const sortedDays = Array.from(activeDaySet).sort();
    let longestStreak = 0;
    let currentStreak = 0;
    for (let i = 0; i < sortedDays.length; i++) {
      if (i === 0) {
        currentStreak = 1;
      } else {
        const prev = new Date(sortedDays[i - 1]).getTime();
        const curr = new Date(sortedDays[i]).getTime();
        currentStreak = curr - prev <= 86_400_000 * 1.5 ? currentStreak + 1 : 1;
      }
      if (currentStreak > longestStreak) longestStreak = currentStreak;
    }

    const reposCreated = repos.filter(
      (r) => r.repoCreatedAt >= start && r.repoCreatedAt <= end,
    ).length;

    let prodSec = 0;
    let distSec = 0;
    let neutSec = 0;
    let idleSec = 0;
    const appTotals = new Map<string, number>();
    const distTotals = new Map<string, number>();

    for (const s of segments) {
      if (s.isBackgroundAudio) continue;
      if (s.isIdle || s.classification === 'idle') {
        idleSec += s.durationSeconds;
        continue;
      }
      const key = s.domain ?? s.appName;
      appTotals.set(key, (appTotals.get(key) ?? 0) + s.durationSeconds);
      if (s.classification === 'productive') prodSec += s.durationSeconds;
      else if (s.classification === 'distracting') {
        distSec += s.durationSeconds;
        distTotals.set(key, (distTotals.get(key) ?? 0) + s.durationSeconds);
      } else if (s.classification === 'neutral') neutSec += s.durationSeconds;
    }

    let prevProdSec = 0;
    let prevDistSec = 0;
    for (const s of prevSegments) {
      if (s.isBackgroundAudio || s.isIdle) continue;
      if (s.classification === 'productive') prevProdSec += s.durationSeconds;
      else if (s.classification === 'distracting') prevDistSec += s.durationSeconds;
    }

    const topMapKey = (m: Map<string, number>): string | null => {
      let best: string | null = null;
      let max = 0;
      for (const [k, v] of m.entries()) {
        if (v > max) {
          max = v;
          best = k;
        }
      }
      return best;
    };

    const repoVisibilityMap = new Map<string, 'public' | 'private'>(
      repos.map((r) => [r.fullName, r.visibility === 'private' ? 'private' : 'public']),
    );
    const rankedRepos = Array.from(repoCommitCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, commitCount]) => ({
        name,
        commits: commitCount,
        visibility: (repoVisibilityMap.get(name) ?? 'private') as 'public' | 'private',
      }));
    const mostActiveRepository = rankedRepos[0]?.name ?? null;

    const longestFocusMinutes = focusSessions.reduce(
      (max, f) => Math.max(max, Math.round(f.actualProductiveSeconds / 60)),
      0,
    );

    const totalContributions =
      commits.length + issues.length + prs.length + reviewsCount;
    const totalProdHours = Math.round((prodSec / 3600) * 10) / 10;
    const totalDistHours = Math.round((distSec / 3600) * 10) / 10;
    const totalNeutHours = Math.round((neutSec / 3600) * 10) / 10;
    const totalIdleHours = Math.round((idleSec / 3600) * 10) / 10;
    const totalTrackedHours =
      Math.round(((prodSec + distSec + neutSec + idleSec) / 3600) * 10) / 10;

    const pctGrowth = (curr: number, prev: number): number | null => {
      if (prev === 0) return null;
      return Math.round(((curr - prev) / prev) * 100);
    };

    const primaryLang =
      technologies.find((t) => t.category === 'language')?.name ?? null;
    const topFramework =
      technologies.find((t) => t.category === 'framework')?.name ?? null;

    const projectsStarted = projects.filter(
      (p) => p.createdAt >= start && p.createdAt <= end,
    ).length;
    const projectsCompleted = projects.filter(
      (p) => p.status === 'completed' && p.updatedAt >= start && p.updatedAt <= end,
    ).length;

    const milestones: Array<{ title: string; date: string; source: string }> = [];
    if (commits[0]) {
      milestones.push({
        title: `First commit of ${label} in ${commits[0].repositoryName}`,
        date: commits[0].committedAt.toISOString(),
        source: 'github',
      });
    }

    const dayCommitCounts = new Map<string, number>();
    for (const c of commits) {
      const dayKey = c.committedAt.toISOString().slice(0, 10);
      dayCommitCounts.set(dayKey, (dayCommitCounts.get(dayKey) ?? 0) + 1);
    }
    let peakDay: string | null = null;
    let peakDayCount = 0;
    for (const [dayKey, cnt] of dayCommitCounts.entries()) {
      if (cnt > peakDayCount) {
        peakDayCount = cnt;
        peakDay = dayKey;
      }
    }
    if (peakDay && peakDayCount >= 2) {
      milestones.push({
        title: `Peak shipping day — ${peakDayCount} commits pushed`,
        date: new Date(`${peakDay}T12:00:00.000Z`).toISOString(),
        source: 'github',
      });
    }

    const firstMerged = prs.find((p) => p.status === 'merged' && p.mergedAt);
    if (firstMerged?.mergedAt) {
      milestones.push({
        title: `Merged PR #${firstMerged.prNumber}${firstMerged.title ? `: ${firstMerged.title}` : ''}`,
        date: firstMerged.mergedAt.toISOString(),
        source: 'github',
      });
    }

    const bestFocus = focusSessions.reduce<(typeof focusSessions)[number] | null>(
      (best, f) =>
        !best || f.actualProductiveSeconds > best.actualProductiveSeconds ? f : best,
      null,
    );
    if (bestFocus && bestFocus.actualProductiveSeconds >= 300) {
      milestones.push({
        title: `Deep focus session (${Math.round(bestFocus.actualProductiveSeconds / 60)}m): ${bestFocus.title}`,
        date: bestFocus.startedAt.toISOString(),
        source: 'focus',
      });
    }

    for (const p of projects.filter((pr) => pr.status === 'completed').slice(0, 3)) {
      milestones.push({
        title: `Completed project: ${p.name}`,
        date: p.updatedAt.toISOString(),
        source: 'project',
      });
    }

    if (commits.length > 1) {
      const lastCommit = commits[commits.length - 1];
      milestones.push({
        title: `Latest commit in ${lastCommit.repositoryName}`,
        date: lastCommit.committedAt.toISOString(),
        source: 'github',
      });
    }

    milestones.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const insights: InsightItem[] = [];
    if (commits.length > 0) {
      insights.push({
        id: 'verified-commits',
        kind: 'verified_statistic',
        title: `${commits.length} tracked commits in ${label}`,
        description: `Recorded across ${repoCommitCounts.size} repositories over ${activeDaySet.size} active development days.`,
        metric: `${commits.length} commits`,
      });
    }
    if (totalDistHours > 0) {
      insights.push({
        id: 'verified-distractions',
        kind: 'verified_statistic',
        title: `${totalDistHours}h spent on distracting apps/sites during scheduled hours`,
        description: topMapKey(distTotals)
          ? `Top distraction source: ${topMapKey(distTotals)}.`
          : 'Calculated from foreground activity segments.',
        metric: `${totalDistHours}h`,
      });
    }
    const commitDelta = pctGrowth(commits.length, prevCommitsCount);
    if (commitDelta !== null) {
      insights.push({
        id: 'trend-commits',
        kind: 'statistical_trend',
        title: `Commit activity ${commitDelta >= 0 ? 'increased' : 'decreased'} by ${Math.abs(commitDelta)}%`,
        description: `Compared with ${prevCommitsCount} commits in the previous period.`,
        metric: `${commitDelta >= 0 ? '+' : ''}${commitDelta}%`,
      });
    }
    const unfinishedProjects = projects.filter((p) => p.status === 'in_progress');
    if (unfinishedProjects.length > 0) {
      insights.push({
        id: 'rec-unfinished',
        kind: 'recommendation',
        title: `Complete ${unfinishedProjects.length} in-progress project${unfinishedProjects.length > 1 ? 's' : ''}`,
        description: `Consider wrapping up "${unfinishedProjects[0].name}" or adding milestones to track remaining work.`,
      });
    }
    if (journals.length === 0) {
      insights.push({
        id: 'rec-journal',
        kind: 'recommendation',
        title: 'Document your recent learnings in Developer Journal',
        description:
          'No journal entries were logged in this period. Recording technical reflections enriches future Wrapped reports.',
      });
    }

    return {
      id: `${periodType}-${year}-${month ?? 'all'}`,
      periodType,
      year,
      month,
      label,
      generatedAt: new Date().toISOString(),
      snapshotLocked: false,
      githubHighlights: {
        totalContributions,
        totalCommits: commits.length,
        repositoriesCreated: reposCreated,
        repositoriesWorkedOn: repoCommitCounts.size,
        issuesCreated: issues.length,
        issuesClosed: issues.filter((i) => i.status === 'closed').length,
        pullRequestsOpened: prs.length,
        pullRequestsMerged: prs.filter((p) => p.status === 'merged').length,
        reviewsCompleted: reviewsCount,
        activeDevelopmentDays: activeDaySet.size,
        longestStreakDays: longestStreak,
      },
      productivityHighlights: {
        totalTrackedHours,
        totalProductiveHours: totalProdHours,
        totalDistractionHours: totalDistHours,
        totalNeutralHours: totalNeutHours,
        totalIdleHours: totalIdleHours,
        averageDailyFocusMinutes:
          focusSessions.length > 0
            ? Math.round(
                focusSessions.reduce((sum, f) => sum + f.actualProductiveSeconds, 0) /
                  60 /
                  focusSessions.length,
              )
            : 0,
        mostUsedApp: topMapKey(appTotals),
        mostDistractingApp: topMapKey(distTotals),
        mostProductivePeriod: activeDaySet.size > 0 ? label : null,
        longestFocusMinutes,
      },
      developerHighlights: {
        mostUsedLanguage: primaryLang,
        mostExploredTechnology: topFramework ?? primaryLang,
        mostActiveRepository,
        topRepositories: rankedRepos,
        mostActiveProject: projects[0]?.name ?? null,
        projectsStarted,
        projectsCompleted,
        technologiesExplored: technologies.slice(0, 8).map((t) => t.name),
        journalEntriesCount: journals.length,
      },
      comparisons: {
        commitGrowthPercent: commitDelta,
        contributionGrowthPercent: pctGrowth(totalContributions, prevCommitsCount + prevPrsCount),
        prGrowthPercent: pctGrowth(prs.length, prevPrsCount),
        productiveHoursDelta:
          prevProdSec > 0
            ? Math.round(((prodSec - prevProdSec) / 3600) * 10) / 10
            : null,
        distractionHoursDelta:
          prevDistSec > 0
            ? Math.round(((distSec - prevDistSec) / 3600) * 10) / 10
            : null,
      },
      milestones,
      insights,
    };
  }
}
