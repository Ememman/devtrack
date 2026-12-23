import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import type {
  AiSummaryListResponse,
  AiSummaryOutboundPayload,
  AiSummaryPreviewResponse,
  AiSummaryPrivacyOptions,
  AiSummaryProviderMode,
  AiSummaryRecord,
  AiSummaryScope,
} from '@devtrack/shared-types';
import { DEFAULT_WORKING_SCHEDULE, formatDateKeyInTimeZone } from '@devtrack/shared-utils';
import { Model, Types } from 'mongoose';
import { AuditService } from '../audit/audit.service';
import {
  AiSummary,
  AiSummaryDocument,
  CalendarEvent,
  CalendarEventDocument,
  Commit,
  CommitDocument,
  DailyProductivityRollup,
  DailyProductivityRollupDocument,
  IdeTelemetrySegment,
  IdeTelemetrySegmentDocument,
  Issue,
  IssueDocument,
  PullRequest,
  PullRequestDocument,
  Review,
  ReviewDocument,
  UserPreference,
  UserPreferenceDocument,
} from '../schemas';
import {
  buildSanitizedAiPayload,
  NEVER_INCLUDED_DATA_CATEGORIES,
  serializeAndHashAiPayload,
  synthesizeLocalSummary,
  validateSafeAiEndpointUrl,
} from './ai-summary.util';

export interface PreviewRequestOptions {
  scope?: AiSummaryScope;
  days?: number;
  maskRepoNames?: boolean;
  includeLanguages?: boolean;
  includeCalendarMetrics?: boolean;
}

export interface GenerateRequestOptions extends PreviewRequestOptions {
  confirmPreviewHash: string;
  providerMode?: AiSummaryProviderMode;
}

@Injectable()
export class AiSummariesService {
  constructor(
    @InjectModel(AiSummary.name)
    private readonly summaryModel: Model<AiSummaryDocument>,
    @InjectModel(UserPreference.name)
    private readonly prefModel: Model<UserPreferenceDocument>,
    @InjectModel(Commit.name)
    private readonly commitModel: Model<CommitDocument>,
    @InjectModel(PullRequest.name)
    private readonly prModel: Model<PullRequestDocument>,
    @InjectModel(Issue.name)
    private readonly issueModel: Model<IssueDocument>,
    @InjectModel(Review.name)
    private readonly reviewModel: Model<ReviewDocument>,
    @InjectModel(DailyProductivityRollup.name)
    private readonly rollupModel: Model<DailyProductivityRollupDocument>,
    @InjectModel(IdeTelemetrySegment.name)
    private readonly ideModel: Model<IdeTelemetrySegmentDocument>,
    @InjectModel(CalendarEvent.name)
    private readonly calendarEventModel: Model<CalendarEventDocument>,
    private readonly auditService: AuditService,
    private readonly configService: ConfigService,
  ) {}

  private getProviderConfig(): {
    configured: boolean;
    url: string | null;
    apiKey: string | null;
    model: string | null;
  } {
    const url =
      this.configService.get<string>('AI_SUMMARY_API_URL')?.trim() ||
      process.env.AI_SUMMARY_API_URL?.trim() ||
      null;
    const apiKey =
      this.configService.get<string>('AI_SUMMARY_API_KEY')?.trim() ||
      process.env.AI_SUMMARY_API_KEY?.trim() ||
      null;
    const model =
      this.configService.get<string>('AI_SUMMARY_MODEL')?.trim() ||
      process.env.AI_SUMMARY_MODEL?.trim() ||
      'gpt-4o-mini';
    return {
      configured: Boolean(url && apiKey),
      url,
      apiKey,
      model: url && apiKey ? model : null,
    };
  }

  private normalizeOptions(options: PreviewRequestOptions): {
    scope: AiSummaryScope;
    days: number;
    privacy: AiSummaryPrivacyOptions;
  } {
    const validScopes: AiSummaryScope[] = [
      'weekly_recap',
      'standup_brief',
      'retro_insights',
    ];
    const scope: AiSummaryScope =
      options.scope && validScopes.includes(options.scope)
        ? options.scope
        : 'weekly_recap';
    const allowedDays = [7, 14, 30];
    const rawDays = Number(options.days) || 7;
    const days = allowedDays.includes(rawDays)
      ? rawDays
      : Math.min(30, Math.max(7, rawDays));
    return {
      scope,
      days,
      privacy: {
        maskRepoNames: options.maskRepoNames !== false,
        includeLanguages: options.includeLanguages !== false,
        includeCalendarMetrics: options.includeCalendarMetrics !== false,
      },
    };
  }

  private async collectSanitizedPayload(
    userId: string,
    options: PreviewRequestOptions,
    now = new Date(),
  ): Promise<{
    scope: AiSummaryScope;
    days: number;
    payload: AiSummaryOutboundPayload;
    payloadJson: string;
    payloadHash: string;
    payloadBytes: number;
  }> {
    const { scope, days, privacy } = this.normalizeOptions(options);
    const userObjId = new Types.ObjectId(userId);
    const since = new Date(now.getTime() - days * 86_400_000);

    const [pref, commits, prsMerged, issuesClosed, reviews, rollups, ideSegs, calEvents] =
      await Promise.all([
        this.prefModel.findOne({ userId: userObjId }).lean().exec(),
        this.commitModel
          .find({ userId: userObjId, committedAt: { $gte: since, $lte: now } })
          .select({ repositoryName: 1 })
          .lean()
          .exec(),
        this.prModel.countDocuments({
          userId: userObjId,
          status: 'merged',
          mergedAt: { $gte: since, $lte: now },
        }),
        this.issueModel.countDocuments({
          userId: userObjId,
          status: 'closed',
          closedAt: { $gte: since, $lte: now },
        }),
        this.reviewModel.countDocuments({
          userId: userObjId,
          submittedAt: { $gte: since, $lte: now },
        }),
        this.rollupModel
          .find({ userId: userObjId })
          .sort({ dateKey: -1 })
          .limit(days)
          .lean()
          .exec(),
        privacy.includeLanguages
          ? this.ideModel
              .find({ userId: userObjId, startedAt: { $gte: since, $lte: now } })
              .select({ languageId: 1, durationSeconds: 1 })
              .lean()
              .exec()
          : Promise.resolve([]),
        privacy.includeCalendarMetrics
          ? this.calendarEventModel
              .find({
                userId: userObjId,
                isMeeting: true,
                startedAt: { $gte: since, $lte: now },
              })
              .select({ durationMinutes: 1 })
              .lean()
              .exec()
          : Promise.resolve([]),
      ]);

    const tz = pref?.timezone || DEFAULT_WORKING_SCHEDULE.timezone;
    const periodStart = formatDateKeyInTimeZone(since, tz);
    const periodEnd = formatDateKeyInTimeZone(now, tz);

    const repoMap = new Map<string, number>();
    for (const c of commits) {
      const rName = (c as { repositoryName?: string }).repositoryName || 'unknown';
      repoMap.set(rName, (repoMap.get(rName) ?? 0) + 1);
    }

    let trackedProductiveSeconds = 0;
    let manualProductiveSeconds = 0;
    let distractingSeconds = 0;
    const focusScores: number[] = [];
    let activeDays = 0;

    for (const r of rollups) {
      const tracked = r.trackedProductiveSeconds ?? r.productiveSeconds ?? 0;
      const manual = r.manualProductiveSeconds ?? 0;
      const dist = r.distractingSeconds ?? 0;
      trackedProductiveSeconds += tracked;
      manualProductiveSeconds += manual;
      distractingSeconds += dist;
      const totalActive = tracked + dist + (r.neutralSeconds ?? 0);
      if (totalActive > 0) {
        activeDays += 1;
        focusScores.push(Math.round((tracked / totalActive) * 100));
      }
    }

    const langMap = new Map<string, number>();
    for (const seg of ideSegs) {
      const lang = (seg as { languageId?: string }).languageId || 'unknown';
      langMap.set(
        lang,
        (langMap.get(lang) ?? 0) + ((seg as { durationSeconds?: number }).durationSeconds ?? 0),
      );
    }

    const meetingMinutes = calEvents.reduce(
      (acc, ev) => acc + ((ev as { durationMinutes?: number }).durationMinutes ?? 0),
      0,
    );

    const payload = buildSanitizedAiPayload(
      {
        scope,
        windowDays: days,
        periodStart,
        periodEnd,
        commits: commits.length,
        prsMerged,
        issuesClosed,
        reviews,
        repoCommitCounts: [...repoMap.entries()].map(([name, count]) => ({
          name,
          commits: count,
        })),
        trackedProductiveSeconds,
        manualProductiveSeconds,
        distractingSeconds,
        focusScores,
        activeDays,
        languageSeconds: [...langMap.entries()].map(([language, seconds]) => ({
          language,
          seconds,
        })),
        meetingMinutes,
        meetingCount: calEvents.length,
      },
      privacy,
    );

    const { payloadJson, payloadHash, payloadBytes } = serializeAndHashAiPayload(payload);
    return { scope, days, payload, payloadJson, payloadHash, payloadBytes };
  }

  async listSummaries(userId: string): Promise<AiSummaryListResponse> {
    const userObjId = new Types.ObjectId(userId);
    const provider = this.getProviderConfig();
    const [pref, rows] = await Promise.all([
      this.prefModel.findOne({ userId: userObjId }).lean().exec(),
      this.summaryModel
        .find({ userId: userObjId })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean()
        .exec(),
    ]);

    return {
      optInAiSummaries: Boolean(pref?.optInAiSummaries),
      providerConfigured: provider.configured,
      providerModel: provider.model,
      items: rows.map((row) => ({
        id: row._id.toString(),
        scope: row.scope,
        days: row.days,
        providerMode: row.providerMode,
        modelName: row.modelName,
        payloadHash: row.payloadHash,
        payloadSnapshot: row.payloadSnapshot,
        summaryMarkdown: row.summaryMarkdown,
        createdAt: new Date(row.createdAt).toISOString(),
      })),
    };
  }

  async previewSummary(
    userId: string,
    options: PreviewRequestOptions,
  ): Promise<AiSummaryPreviewResponse> {
    const provider = this.getProviderConfig();
    const { payload, payloadJson, payloadHash, payloadBytes } =
      await this.collectSanitizedPayload(userId, options);

    return {
      payload,
      payloadJson,
      payloadHash,
      payloadBytes,
      neverIncluded: NEVER_INCLUDED_DATA_CATEGORIES,
      providerConfigured: provider.configured,
      providerModel: provider.model,
    };
  }

  async generateSummary(
    userId: string,
    options: GenerateRequestOptions,
    fetchFn: typeof fetch = fetch,
  ): Promise<AiSummaryRecord> {
    const userObjId = new Types.ObjectId(userId);
    const pref = await this.prefModel.findOne({ userId: userObjId }).lean().exec();
    if (!pref?.optInAiSummaries) {
      throw new ForbiddenException(
        'AI Summaries are strictly opt-in. Enable AI Summaries in Privacy Center first.',
      );
    }

    const { scope, days, payload, payloadJson, payloadHash } =
      await this.collectSanitizedPayload(userId, options);

    if (
      !options.confirmPreviewHash ||
      options.confirmPreviewHash.trim().toLowerCase() !== payloadHash
    ) {
      throw new BadRequestException(
        'Preview payload hash mismatch. Refresh the data preview and confirm the exact payload before generating.',
      );
    }

    const provider = this.getProviderConfig();
    const requestedMode: AiSummaryProviderMode =
      options.providerMode === 'provider' && provider.configured ? 'provider' : 'local';

    let summaryMarkdown: string;
    let modelName = 'devtrack-local-synthesizer-v1';

    if (requestedMode === 'provider' && provider.url && provider.apiKey) {
      const safeUrl = validateSafeAiEndpointUrl(provider.url);
      modelName = provider.model ?? 'external-llm';
      const res = await fetchFn(safeUrl.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider.apiKey}`,
        },
        body: JSON.stringify({
          model: modelName,
          temperature: 0.3,
          messages: [
            {
              role: 'system',
              content:
                'You are a concise developer productivity coach. Summarize ONLY the provided aggregate JSON metrics in Markdown. Do not invent facts.',
            },
            {
              role: 'user',
              content: payloadJson,
            },
          ],
        }),
        signal: AbortSignal.timeout(15_000),
      });

      if (!res.ok) {
        throw new BadRequestException(`External AI provider returned HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data?.choices?.[0]?.message?.content?.trim();
      if (!content) {
        throw new BadRequestException('External AI provider returned an empty summary');
      }
      summaryMarkdown = content.slice(0, 12_000);
    } else {
      summaryMarkdown = synthesizeLocalSummary(payload);
    }

    const created = await this.summaryModel.create({
      userId: userObjId,
      scope,
      days,
      providerMode: requestedMode,
      modelName,
      payloadHash,
      payloadSnapshot: payload,
      summaryMarkdown,
    });

    void this.auditService.record({
      userId: userObjId,
      action: 'ai_summary.generated',
      metadata: {
        scope,
        days,
        providerMode: requestedMode,
        modelName,
        payloadHash,
      },
    });

    return {
      id: created._id.toString(),
      scope: created.scope,
      days: created.days,
      providerMode: created.providerMode,
      modelName: created.modelName,
      payloadHash: created.payloadHash,
      payloadSnapshot: created.payloadSnapshot,
      summaryMarkdown: created.summaryMarkdown,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async deleteSummary(userId: string, id: string): Promise<{ deleted: true }> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('AI summary not found');
    }
    const removed = await this.summaryModel
      .findOneAndDelete({
        _id: new Types.ObjectId(id),
        userId: new Types.ObjectId(userId),
      })
      .exec();
    if (!removed) {
      throw new NotFoundException('AI summary not found');
    }
    return { deleted: true };
  }
}
