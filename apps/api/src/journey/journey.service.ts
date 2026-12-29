import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { AchievementRecord } from '@devtrack/shared-types';
import { Model, Types } from 'mongoose';

/** Normalize user-supplied domain entries to bare lowercase hostnames (never full URLs or paths). */
export function normalizeProjectDomains(raw?: string[]): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (typeof entry !== 'string') continue;
    let cleaned = entry.trim().toLowerCase();
    if (!cleaned) continue;
    cleaned = cleaned.replace(/^https?:\/\//, '');
    cleaned = cleaned.split(/[/?#]/)[0] ?? '';
    cleaned = cleaned.replace(/:\d+$/, '');
    cleaned = cleaned.replace(/^www\./, '').replace(/^\.+|\.+$/g, '');
    if (!cleaned || cleaned.length > 253 || !/^[a-z0-9.-]+$/.test(cleaned)) continue;
    seen.add(cleaned);
    if (seen.size >= 25) break;
  }
  return Array.from(seen);
}

/** Strip any accidental filesystem path segments so only the workspace folder basename is stored. */
export function normalizeProjectWorkspaceName(raw?: string | null): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().replace(/\\/g, '/').replace(/\/+$/, '');
  if (!trimmed) return undefined;
  const parts = trimmed.split('/').filter(Boolean);
  const basename = (parts[parts.length - 1] ?? '').trim().slice(0, 120);
  return basename.length > 0 ? basename : undefined;
}

export function normalizeProjectRepositoryIds(raw?: string[]): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  for (const entry of raw) {
    if (typeof entry !== 'string') continue;
    const trimmed = entry.trim();
    if (!trimmed) continue;
    seen.add(trimmed);
    if (seen.size >= 50) break;
  }
  return Array.from(seen);
}
import {
  Achievement,
  AchievementDocument,
  Commit,
  CommitDocument,
  Goal,
  GoalDocument,
  JournalEntry,
  JournalEntryDocument,
  Project,
  ProjectDocument,
  ProjectMilestone,
  ProjectMilestoneDocument,
  PullRequest,
  PullRequestDocument,
  Repository,
  RepositoryDocument,
  Technology,
  TechnologyDocument,
} from '../schemas';

@Injectable()
export class JourneyService {
  constructor(
    @InjectModel(Project.name) private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(ProjectMilestone.name)
    private readonly milestoneModel: Model<ProjectMilestoneDocument>,
    @InjectModel(JournalEntry.name)
    private readonly journalModel: Model<JournalEntryDocument>,
    @InjectModel(Technology.name) private readonly techModel: Model<TechnologyDocument>,
    @InjectModel(Goal.name) private readonly goalModel: Model<GoalDocument>,
    @InjectModel(Achievement.name)
    private readonly achievementModel: Model<AchievementDocument>,
    @InjectModel(Repository.name) private readonly repoModel: Model<RepositoryDocument>,
    @InjectModel(Commit.name) private readonly commitModel: Model<CommitDocument>,
    @InjectModel(PullRequest.name) private readonly prModel: Model<PullRequestDocument>,
  ) {}

  async listProjects(userId: string) {
    const userObjId = new Types.ObjectId(userId);
    const [projects, milestones] = await Promise.all([
      this.projectModel.find({ userId: userObjId }).sort({ updatedAt: -1 }).lean().exec(),
      this.milestoneModel.find({ userId: userObjId }).lean().exec(),
    ]);

    const byProject = new Map<string, typeof milestones>();
    for (const m of milestones) {
      const pid = m.projectId.toString();
      const arr = byProject.get(pid) ?? [];
      arr.push(m);
      byProject.set(pid, arr);
    }

    return projects.map((p) => {
      const pid = p._id.toString();
      const pMilestones = (byProject.get(pid) ?? []).map((m) => ({
        id: m._id.toString(),
        projectId: pid,
        title: m.title,
        description: m.description,
        dueDate: m.dueDate ? m.dueDate.toISOString() : null,
        completed: m.completed,
        completedAt: m.completedAt ? m.completedAt.toISOString() : null,
      }));
      return {
        ...p,
        id: pid,
        repositoryIds: p.repositoryIds ?? [],
        domains: p.domains ?? [],
        startDate: p.startDate ? p.startDate.toISOString() : null,
        deadline: p.deadline ? p.deadline.toISOString() : null,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
        milestones: pMilestones,
      };
    });
  }

  async createProject(
    userId: string,
    dto: {
      name: string;
      description?: string;
      status?: Project['status'];
      repositoryIds?: string[];
      technologies?: string[];
      goals?: string[];
      workspaceName?: string;
      domains?: string[];
      startDate?: string;
      deadline?: string;
      notes?: string;
    },
  ) {
    const doc = await this.projectModel.create({
      userId: new Types.ObjectId(userId),
      name: dto.name,
      description: dto.description,
      status: dto.status ?? 'planning',
      repositoryIds: normalizeProjectRepositoryIds(dto.repositoryIds),
      technologies: dto.technologies ?? [],
      goals: dto.goals ?? [],
      workspaceName: normalizeProjectWorkspaceName(dto.workspaceName),
      domains: normalizeProjectDomains(dto.domains),
      startDate: dto.startDate ? new Date(dto.startDate) : null,
      deadline: dto.deadline ? new Date(dto.deadline) : null,
      notes: dto.notes,
    });
    return { ...doc.toObject(), id: doc._id.toString() };
  }

  async updateProject(
    userId: string,
    id: string,
    dto: Partial<{
      name: string;
      description: string;
      status: Project['status'];
      repositoryIds: string[];
      technologies: string[];
      goals: string[];
      workspaceName: string;
      domains: string[];
      progressPercentage: number;
      notes: string;
    }>,
  ) {
    const sanitized: Record<string, unknown> = { ...dto };
    if (dto.repositoryIds !== undefined) {
      sanitized.repositoryIds = normalizeProjectRepositoryIds(dto.repositoryIds);
    }
    if (dto.domains !== undefined) {
      sanitized.domains = normalizeProjectDomains(dto.domains);
    }
    if (dto.workspaceName !== undefined) {
      sanitized.workspaceName = normalizeProjectWorkspaceName(dto.workspaceName) ?? '';
    }
    const updated = await this.projectModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: sanitized },
      { new: true },
    );
    if (!updated) throw new NotFoundException('Project not found');
    return { ...updated.toObject(), id: updated._id.toString() };
  }

  async deleteProject(userId: string, id: string) {
    const userObjId = new Types.ObjectId(userId);
    const projectObjId = new Types.ObjectId(id);
    await Promise.all([
      this.projectModel.deleteOne({ _id: projectObjId, userId: userObjId }),
      this.milestoneModel.deleteMany({ projectId: projectObjId, userId: userObjId }),
    ]);
    return { deleted: true };
  }

  async addMilestone(
    userId: string,
    projectId: string,
    dto: { title: string; description?: string; dueDate?: string },
  ) {
    const m = await this.milestoneModel.create({
      userId: new Types.ObjectId(userId),
      projectId: new Types.ObjectId(projectId),
      title: dto.title,
      description: dto.description,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
    });
    await this.recalculateProjectProgress(userId, projectId);
    return { ...m.toObject(), id: m._id.toString() };
  }

  async toggleMilestone(userId: string, milestoneId: string, completed: boolean) {
    const m = await this.milestoneModel.findOneAndUpdate(
      { _id: new Types.ObjectId(milestoneId), userId: new Types.ObjectId(userId) },
      { $set: { completed, completedAt: completed ? new Date() : null } },
      { new: true },
    );
    if (!m) throw new NotFoundException('Milestone not found');
    await this.recalculateProjectProgress(userId, m.projectId.toString());
    return { ...m.toObject(), id: m._id.toString() };
  }

  private async recalculateProjectProgress(userId: string, projectId: string) {
    const all = await this.milestoneModel
      .find({ userId: new Types.ObjectId(userId), projectId: new Types.ObjectId(projectId) })
      .lean()
      .exec();
    if (all.length === 0) return;
    const done = all.filter((m) => m.completed).length;
    const progressPercentage = Math.round((done / all.length) * 100);
    await this.projectModel.updateOne(
      { _id: new Types.ObjectId(projectId) },
      { $set: { progressPercentage } },
    );
  }

  async listJournal(
    userId: string,
    query: { search?: string; category?: string; tag?: string },
  ) {
    const filter: Record<string, unknown> = { userId: new Types.ObjectId(userId) };
    if (query.category) filter.category = query.category;
    if (query.tag) filter.tags = query.tag;
    if (query.search) {
      filter.$or = [
        { title: { $regex: query.search, $options: 'i' } },
        { description: { $regex: query.search, $options: 'i' } },
      ];
    }

    const items = await this.journalModel
      .find(filter)
      .sort({ date: -1 })
      .limit(200)
      .lean()
      .exec();

    return items.map((j) => ({
      ...j,
      id: j._id.toString(),
      date: j.date.toISOString(),
      projectId: j.projectId ? j.projectId.toString() : null,
      repositoryId: j.repositoryId ? j.repositoryId.toString() : null,
      createdAt: j.createdAt.toISOString(),
      updatedAt: j.updatedAt.toISOString(),
    }));
  }

  async createJournal(
    userId: string,
    dto: {
      title: string;
      description: string;
      date?: string;
      category?: JournalEntry['category'];
      tags?: string[];
      technologies?: string[];
      projectId?: string;
      repositoryId?: string;
      timeSpentMinutes?: number;
      tomorrowsGoals?: string;
    },
  ) {
    const doc = await this.journalModel.create({
      userId: new Types.ObjectId(userId),
      title: dto.title,
      description: dto.description,
      date: dto.date ? new Date(dto.date) : new Date(),
      category: dto.category ?? 'worked_on',
      tags: dto.tags ?? [],
      technologies: dto.technologies ?? [],
      projectId:
        dto.projectId && Types.ObjectId.isValid(dto.projectId)
          ? new Types.ObjectId(dto.projectId)
          : undefined,
      repositoryId:
        dto.repositoryId && Types.ObjectId.isValid(dto.repositoryId)
          ? new Types.ObjectId(dto.repositoryId)
          : undefined,
      timeSpentMinutes: dto.timeSpentMinutes ?? null,
      tomorrowsGoals: dto.tomorrowsGoals,
    });
    return { ...doc.toObject(), id: doc._id.toString() };
  }

  async updateJournal(userId: string, id: string, dto: Record<string, unknown>) {
    const updated = await this.journalModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: dto },
      { new: true },
    );
    if (!updated) throw new NotFoundException('Journal entry not found');
    return { ...updated.toObject(), id: updated._id.toString() };
  }

  async deleteJournal(userId: string, id: string) {
    await this.journalModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return { deleted: true };
  }

  async listTechnologies(userId: string) {
    const items = await this.techModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ usageCount: -1, lastUsedAt: -1 })
      .lean()
      .exec();
    return items.map((t) => ({
      ...t,
      id: t._id.toString(),
      firstSeenAt: t.firstSeenAt.toISOString(),
      lastUsedAt: t.lastUsedAt.toISOString(),
    }));
  }

  async addTechnology(
    userId: string,
    dto: { name: string; category?: Technology['category'] },
  ) {
    const now = new Date();
    const doc = await this.techModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), name: dto.name.trim() },
      {
        $setOnInsert: {
          userId: new Types.ObjectId(userId),
          name: dto.name.trim(),
          category: dto.category ?? 'framework',
          source: 'manual',
          firstSeenAt: now,
        },
        $set: { lastUsedAt: now },
        $inc: { usageCount: 1 },
      },
      { upsert: true, new: true },
    );
    return { ...doc.toObject(), id: doc._id.toString() };
  }

  async listGoals(userId: string) {
    const userObjId = new Types.ObjectId(userId);
    const [goals, repoCount, commitCount, mergedPrCount, completedProjects] =
      await Promise.all([
        this.goalModel.find({ userId: userObjId }).sort({ createdAt: -1 }).lean().exec(),
        this.repoModel.countDocuments({ userId: userObjId }),
        this.commitModel.countDocuments({ userId: userObjId }),
        this.prModel.countDocuments({ userId: userObjId, status: 'merged' }),
        this.projectModel.countDocuments({ userId: userObjId, status: 'completed' }),
      ]);

    const autoMetrics: Record<string, number> = {
      repositories: repoCount,
      commits: commitCount,
      merged_prs: mergedPrCount,
      completed_projects: completedProjects,
    };

    return goals.map((g) => {
      const currentValue =
        g.type === 'auto_github' && g.metricKey && g.metricKey in autoMetrics
          ? autoMetrics[g.metricKey]
          : g.currentValue;
      const status = currentValue >= g.targetValue ? 'completed' : g.status;
      return {
        ...g,
        id: g._id.toString(),
        currentValue,
        status,
        deadline: g.deadline ? g.deadline.toISOString() : null,
        createdAt: g.createdAt.toISOString(),
        updatedAt: g.updatedAt.toISOString(),
      };
    });
  }

  async createGoal(
    userId: string,
    dto: {
      title: string;
      description?: string;
      type?: Goal['type'];
      metricKey?: string;
      targetValue: number;
      currentValue?: number;
      unit?: string;
      deadline?: string;
    },
  ) {
    const doc = await this.goalModel.create({
      userId: new Types.ObjectId(userId),
      title: dto.title,
      description: dto.description,
      type: dto.type ?? 'manual',
      metricKey: dto.metricKey,
      targetValue: dto.targetValue,
      currentValue: dto.currentValue ?? 0,
      unit: dto.unit ?? 'items',
      deadline: dto.deadline ? new Date(dto.deadline) : null,
    });
    return { ...doc.toObject(), id: doc._id.toString() };
  }

  async updateGoal(
    userId: string,
    id: string,
    dto: Partial<{ title: string; currentValue: number; targetValue: number; status: Goal['status'] }>,
  ) {
    const updated = await this.goalModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: dto },
      { new: true },
    );
    if (!updated) throw new NotFoundException('Goal not found');
    return { ...updated.toObject(), id: updated._id.toString() };
  }

  async deleteGoal(userId: string, id: string) {
    await this.goalModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return { deleted: true };
  }

  async evaluateAndListAchievements(userId: string): Promise<AchievementRecord[]> {
    const userObjId = new Types.ObjectId(userId);
    const [
      repos,
      commits,
      mergedPrs,
      completedProjects,
      journals,
      technologies,
      completedGoals,
      unlockedDocs,
    ] = await Promise.all([
      this.repoModel.countDocuments({ userId: userObjId }),
      this.commitModel.countDocuments({ userId: userObjId }),
      this.prModel.countDocuments({ userId: userObjId, status: 'merged' }),
      this.projectModel.countDocuments({ userId: userObjId, status: 'completed' }),
      this.journalModel.countDocuments({ userId: userObjId }),
      this.techModel.countDocuments({ userId: userObjId }),
      this.goalModel.countDocuments({ userId: userObjId, status: 'completed' }),
      this.achievementModel.find({ userId: userObjId }).lean().exec(),
    ]);

    const unlockedMap = new Map(unlockedDocs.map((a) => [a.code, a]));

    const catalog: Array<{
      code: string;
      title: string;
      description: string;
      category: 'github' | 'productivity' | 'journey';
      currentValue: number;
      targetValue: number;
      unitLabel: string;
    }> = [
      {
        code: 'first_repo',
        title: 'First Repository',
        description: 'Synchronize at least 1 GitHub repository.',
        category: 'github',
        currentValue: repos,
        targetValue: 1,
        unitLabel: repos === 1 ? 'repository' : 'repositories',
      },
      {
        code: 'repo_collector',
        title: 'Repository Builder',
        description: 'Build and synchronize 10 GitHub repositories.',
        category: 'github',
        currentValue: repos,
        targetValue: 10,
        unitLabel: 'repositories',
      },
      {
        code: 'first_commit',
        title: 'First Commit',
        description: 'Record your first tracked GitHub commit.',
        category: 'github',
        currentValue: commits,
        targetValue: 1,
        unitLabel: commits === 1 ? 'commit' : 'commits',
      },
      {
        code: 'hundred_commits',
        title: '100 Commits',
        description: 'Reach 100 tracked commits across your repositories.',
        category: 'github',
        currentValue: commits,
        targetValue: 100,
        unitLabel: 'commits',
      },
      {
        code: 'five_hundred_commits',
        title: '500 Commits',
        description: 'Reach 500 tracked commits across your repositories.',
        category: 'github',
        currentValue: commits,
        targetValue: 500,
        unitLabel: 'commits',
      },
      {
        code: 'thousand_commits',
        title: '1,000 Commits',
        description: 'Reach 1,000 tracked commits across your repositories.',
        category: 'github',
        currentValue: commits,
        targetValue: 1000,
        unitLabel: 'commits',
      },
      {
        code: 'first_merged_pr',
        title: 'First Merged Pull Request',
        description: 'Merge your first pull request on GitHub.',
        category: 'github',
        currentValue: mergedPrs,
        targetValue: 1,
        unitLabel: mergedPrs === 1 ? 'merged PR' : 'merged PRs',
      },
      {
        code: 'pr_shipper',
        title: 'PR Shipper',
        description: 'Merge 10 pull requests across your repositories.',
        category: 'github',
        currentValue: mergedPrs,
        targetValue: 10,
        unitLabel: 'merged PRs',
      },
      {
        code: 'first_completed_project',
        title: 'First Completed Project',
        description: 'Mark your first DevTrack project as Completed.',
        category: 'journey',
        currentValue: completedProjects,
        targetValue: 1,
        unitLabel: completedProjects === 1 ? 'project' : 'projects',
      },
      {
        code: 'reflective_developer',
        title: 'Reflective Developer',
        description: 'Write 5 Developer Journal entries.',
        category: 'journey',
        currentValue: journals,
        targetValue: 5,
        unitLabel: 'journal entries',
      },
      {
        code: 'polyglot_dev',
        title: 'Polyglot Stack',
        description: 'Track at least 5 languages or frameworks in your stack.',
        category: 'journey',
        currentValue: technologies,
        targetValue: 5,
        unitLabel: 'technologies',
      },
      {
        code: 'goal_crusher',
        title: 'Goal Crusher',
        description: 'Complete at least 1 developer goal.',
        category: 'journey',
        currentValue: completedGoals,
        targetValue: 1,
        unitLabel: completedGoals === 1 ? 'goal' : 'goals',
      },
    ];

    const results: AchievementRecord[] = [];
    for (const item of catalog) {
      const satisfied = item.currentValue >= item.targetValue;
      const existing = unlockedMap.get(item.code);
      let unlockedId: string | null = existing ? existing._id.toString() : null;
      let unlockedAt: string | null = existing ? existing.unlockedAt.toISOString() : null;

      if (satisfied && !existing) {
        const created = await this.achievementModel.create({
          userId: userObjId,
          code: item.code,
          title: item.title,
          description: item.description,
          category: item.category,
          unlockedAt: new Date(),
        });
        unlockedId = created._id.toString();
        unlockedAt = created.unlockedAt.toISOString();
      }

      const unlocked = Boolean(unlockedId);
      const timesEarned =
        item.targetValue > 0 ? Math.floor(item.currentValue / item.targetValue) : 0;

      results.push({
        id: unlockedId ?? item.code,
        code: item.code,
        title: item.title,
        description: item.description,
        category: item.category,
        unlocked,
        unlockedAt,
        currentValue: item.currentValue,
        targetValue: item.targetValue,
        unitLabel: item.unitLabel,
        timesEarned: unlocked ? Math.max(1, timesEarned) : 0,
        progressText: `${item.currentValue.toLocaleString()} / ${item.targetValue.toLocaleString()} ${item.unitLabel}`,
      });
    }

    return results;
  }
}
