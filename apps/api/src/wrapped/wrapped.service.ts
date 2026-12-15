import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { InsightItem, WrappedReportRecord } from '@devtrack/shared-types';
import { Model, Types } from 'mongoose';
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
  YearlyReport,
  YearlyReportDocument,
} from '../schemas';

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
  ) {}

  async getOrGenerateMonthly(
    userId: string,
    year: number,
    month: number,
    forceRegenerate = false,
  ): Promise<WrappedReportRecord> {
    const userObjId = new Types.ObjectId(userId);
    const existing = await this.monthlyModel
      .findOne({ userId: userObjId, year, month })
      .lean()
      .exec();

    // Preserve locked snapshots unless explicitly forced or missing real repo names / topRepositories
    const existingSnap = existing?.snapshot as unknown as WrappedReportRecord | undefined;
    const needsSchemaUpgrade =
      existingSnap?.developerHighlights?.mostActiveRepository === 'Private Repository' ||
      existingSnap?.developerHighlights?.topRepositories === undefined;
    if (existing && !needsSchemaUpgrade && (!forceRegenerate || existing.snapshotLocked)) {
      return existingSnap!;
    }

    const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
    const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    const prevMonthDate = new Date(Date.UTC(year, month - 2, 1));
    const prevStart = new Date(
      Date.UTC(prevMonthDate.getUTCFullYear(), prevMonthDate.getUTCMonth(), 1),
    );
    const prevEnd = new Date(
      Date.UTC(prevMonthDate.getUTCFullYear(), prevMonthDate.getUTCMonth() + 1, 0, 23, 59, 59, 999),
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
    );

    const now = new Date();
    const isPastMonth =
      year < now.getUTCFullYear() ||
      (year === now.getUTCFullYear() && month < now.getUTCMonth() + 1);

    const saved = await this.monthlyModel.findOneAndUpdate(
      { userId: userObjId, year, month },
      {
        $set: {
          userId: userObjId,
          year,
          month,
          label,
          snapshotLocked: isPastMonth,
          snapshot: { ...report, snapshotLocked: isPastMonth },
        },
      },
      { upsert: true, new: true },
    );

    return {
      ...(saved.snapshot as unknown as WrappedReportRecord),
      id: saved._id.toString(),
    };
  }

  async getOrGenerateYearly(
    userId: string,
    year: number,
    forceRegenerate = false,
  ): Promise<WrappedReportRecord> {
    const userObjId = new Types.ObjectId(userId);
    const existing = await this.yearlyModel
      .findOne({ userId: userObjId, year })
      .lean()
      .exec();

    const existingSnap = existing?.snapshot as unknown as WrappedReportRecord | undefined;
    const needsSchemaUpgrade =
      existingSnap?.developerHighlights?.mostActiveRepository === 'Private Repository' ||
      existingSnap?.developerHighlights?.topRepositories === undefined;
    if (existing && !needsSchemaUpgrade && (!forceRegenerate || existing.snapshotLocked)) {
      return existingSnap!;
    }

    const start = new Date(Date.UTC(year, 0, 1, 0, 0, 0));
    const end = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
    const prevStart = new Date(Date.UTC(year - 1, 0, 1, 0, 0, 0));
    const prevEnd = new Date(Date.UTC(year - 1, 11, 31, 23, 59, 59, 999));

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
    );

    const isPastYear = year < new Date().getUTCFullYear();
    const saved = await this.yearlyModel.findOneAndUpdate(
      { userId: userObjId, year },
      {
        $set: {
          userId: userObjId,
          year,
          label,
          snapshotLocked: isPastYear,
          snapshot: { ...report, snapshotLocked: isPastYear },
        },
      },
      { upsert: true, new: true },
    );

    return {
      ...(saved.snapshot as unknown as WrappedReportRecord),
      id: saved._id.toString(),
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
    const now = new Date();
    const report = await this.getOrGenerateMonthly(
      userId,
      now.getUTCFullYear(),
      now.getUTCMonth() + 1,
      true,
    );
    return report.insights;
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
        .find({ userId: userObjId, startedAt: { $gte: start, $lte: end } })
        .lean()
        .exec(),
      this.segmentModel
        .find({ userId: userObjId, startedAt: { $gte: prevStart, $lte: prevEnd } })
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

    // GitHub metrics
    const repoCommitCounts = new Map<string, number>();
    const activeDaySet = new Set<string>();
    for (const c of commits) {
      repoCommitCounts.set(
        c.repositoryName,
        (repoCommitCounts.get(c.repositoryName) ?? 0) + 1,
      );
      activeDaySet.add(c.committedAt.toISOString().slice(0, 10));
    }

    // Calculate longest streak from activeDaySet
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

    // Desktop metrics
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

    // Include real repository names (public and private) for the authenticated owner's Wrapped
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

    // Build honest, evidence-backed chronological timeline milestones
    const milestones: Array<{ title: string; date: string; source: string }> = [];
    if (commits[0]) {
      milestones.push({
        title: `First commit of ${label} in ${commits[0].repositoryName}`,
        date: commits[0].committedAt.toISOString(),
        source: 'github',
      });
    }

    // Peak commit day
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

    // Build real data-driven Insights distinguishing verified stats, trends, and recommendations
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
