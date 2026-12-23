import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type {
  IdeTelemetryBucket,
  IdeTelemetrySegmentInput,
  IdeTelemetrySummary,
} from '@devtrack/shared-types';
import { Model, Types } from 'mongoose';
import { sha256Hex } from '../common/crypto.util';
import {
  ApiKey,
  ApiKeyDocument,
  IdeTelemetrySegment,
  IdeTelemetrySegmentDocument,
  Project,
  ProjectDocument,
  UserPreference,
  UserPreferenceDocument,
} from '../schemas';

/** Strip any accidental path segments so only the workspace folder basename is ever stored. */
export function sanitizeWorkspaceBasename(raw: string): string {
  const normalized = raw.trim().replace(/\\/g, '/').replace(/\/+$/, '');
  const parts = normalized.split('/').filter(Boolean);
  const last = parts[parts.length - 1] ?? 'unknown';
  return last.slice(0, 120);
}

export function sanitizeBranchName(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/[\r\n\t]+/g, '').slice(0, 120);
  return cleaned.length > 0 ? cleaned : null;
}

@Injectable()
export class IdeTelemetryService {
  constructor(
    @InjectModel(IdeTelemetrySegment.name)
    private readonly ideSegmentModel: Model<IdeTelemetrySegmentDocument>,
    @InjectModel(UserPreference.name)
    private readonly prefModel: Model<UserPreferenceDocument>,
    @InjectModel(Project.name)
    private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(ApiKey.name)
    private readonly apiKeyModel: Model<ApiKeyDocument>,
  ) {}

  async authenticatePatForIdeWrite(rawToken: string): Promise<string> {
    const clean = rawToken.trim();
    if (!clean.startsWith('dt_pat_')) {
      throw new UnauthorizedException('Valid Personal Access Token (dt_pat_*) with write:ide scope is required');
    }
    const keyHash = sha256Hex(clean);
    const key = await this.apiKeyModel
      .findOne({ keyHash, revokedAt: null })
      .lean()
      .exec();

    if (!key) {
      throw new UnauthorizedException('Invalid or revoked Personal Access Token');
    }
    if (key.expiresAt && new Date(key.expiresAt).getTime() <= Date.now()) {
      throw new UnauthorizedException('Personal Access Token has expired');
    }
    if (!Array.isArray(key.scopes) || !key.scopes.includes('write:ide')) {
      throw new UnauthorizedException('Personal Access Token is missing required write:ide scope');
    }

    await this.apiKeyModel
      .updateOne({ _id: key._id }, { $set: { lastUsedAt: new Date() } })
      .exec();

    return key.userId.toString();
  }

  async ingestBatch(
    userId: string,
    segments: IdeTelemetrySegmentInput[],
  ): Promise<{ received: number; inserted: number; skippedOptIn: boolean }> {
    const userObjId = new Types.ObjectId(userId);
    const pref = await this.prefModel
      .findOne({ userId: userObjId })
      .select({ trackingConsentAcceptedAt: 1, optInIdeTelemetry: 1 })
      .lean()
      .exec();

    const optedIn = Boolean(pref?.trackingConsentAcceptedAt && pref?.optInIdeTelemetry === true);
    if (!optedIn) {
      return { received: segments.length, inserted: 0, skippedOptIn: true };
    }

    const projects = await this.projectModel
      .find({ userId: userObjId })
      .select({ _id: 1, name: 1, workspaceName: 1 })
      .lean()
      .exec();

    const projectByWorkspace = new Map<string, Types.ObjectId>();
    for (const p of projects) {
      if (p.workspaceName?.trim()) {
        projectByWorkspace.set(p.workspaceName.trim().toLowerCase(), p._id);
      }
      if (p.name?.trim()) {
        projectByWorkspace.set(p.name.trim().toLowerCase(), p._id);
      }
    }

    let inserted = 0;
    for (const seg of segments) {
      if (seg.durationSeconds <= 0) continue;
      const workspaceName = sanitizeWorkspaceBasename(seg.workspaceName);
      const language = seg.language.trim().toLowerCase().slice(0, 64);
      const branch = sanitizeBranchName(seg.branch);
      const matchedProjectId = projectByWorkspace.get(workspaceName.toLowerCase()) ?? null;

      const res = await this.ideSegmentModel.updateOne(
        { userId: userObjId, segmentId: seg.segmentId },
        {
          $setOnInsert: {
            userId: userObjId,
            projectId: matchedProjectId,
            segmentId: seg.segmentId,
            workspaceName,
            language,
            branch,
            startedAt: new Date(seg.startedAt),
            endedAt: new Date(seg.endedAt),
            durationSeconds: Math.min(86_400, Math.round(seg.durationSeconds)),
          },
        },
        { upsert: true },
      );

      if ((res.upsertedCount ?? 0) > 0) {
        inserted++;
      }
    }

    return { received: segments.length, inserted, skippedOptIn: false };
  }

  async getSummary(userId: string, days = 7): Promise<IdeTelemetrySummary> {
    const safeDays = Math.min(90, Math.max(1, Math.round(Number(days) || 7)));
    const userObjId = new Types.ObjectId(userId);
    const since = new Date(Date.now() - safeDays * 86_400_000);

    const [pref, segments] = await Promise.all([
      this.prefModel
        .findOne({ userId: userObjId })
        .select({ trackingConsentAcceptedAt: 1, optInIdeTelemetry: 1 })
        .lean()
        .exec(),
      this.ideSegmentModel
        .find({ userId: userObjId, startedAt: { $gte: since } })
        .lean()
        .exec(),
    ]);

    const byProjectMap = new Map<string, number>();
    const byLanguageMap = new Map<string, number>();
    const byBranchMap = new Map<string, number>();
    let totalSeconds = 0;

    for (const seg of segments) {
      const dur = seg.durationSeconds ?? 0;
      totalSeconds += dur;
      byProjectMap.set(seg.workspaceName, (byProjectMap.get(seg.workspaceName) ?? 0) + dur);
      byLanguageMap.set(seg.language, (byLanguageMap.get(seg.language) ?? 0) + dur);
      if (seg.branch) {
        byBranchMap.set(seg.branch, (byBranchMap.get(seg.branch) ?? 0) + dur);
      }
    }

    const toBuckets = (map: Map<string, number>): IdeTelemetryBucket[] =>
      Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([name, seconds]) => ({
          name,
          seconds,
          percentage: totalSeconds > 0 ? Math.round((seconds / totalSeconds) * 1000) / 10 : 0,
        }));

    return {
      days: safeDays,
      totalSeconds,
      optInEnabled: Boolean(pref?.trackingConsentAcceptedAt && pref?.optInIdeTelemetry === true),
      byProject: toBuckets(byProjectMap),
      byLanguage: toBuckets(byLanguageMap),
      byBranch: toBuckets(byBranchMap),
    };
  }
}
