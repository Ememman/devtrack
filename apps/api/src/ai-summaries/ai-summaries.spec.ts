import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import {
  buildSanitizedAiPayload,
  serializeAndHashAiPayload,
  synthesizeLocalSummary,
  validateSafeAiEndpointUrl,
} from './ai-summary.util';
import { AiSummariesService } from './ai-summaries.service';

describe('AI Summary payload sanitization & local synthesis', () => {
  it('masks repository names by default and never includes raw text or sensitive fields', () => {
    const payload = buildSanitizedAiPayload(
      {
        scope: 'weekly_recap',
        windowDays: 7,
        periodStart: '2026-12-16',
        periodEnd: '2026-12-23',
        commits: 18,
        prsMerged: 4,
        issuesClosed: 3,
        reviews: 5,
        repoCommitCounts: [
          { name: 'secret-client/payments-core', commits: 12 },
          { name: 'personal/devtrack', commits: 6 },
        ],
        trackedProductiveSeconds: 18 * 3600,
        manualProductiveSeconds: 3600,
        distractingSeconds: 2 * 3600,
        focusScores: [80, 90],
        activeDays: 5,
        languageSeconds: [{ language: 'typescript', seconds: 14 * 3600 }],
        meetingMinutes: 180,
        meetingCount: 4,
      },
      {
        maskRepoNames: true,
        includeLanguages: true,
        includeCalendarMetrics: true,
      },
    );

    const { payloadJson, payloadHash } = serializeAndHashAiPayload(payload);
    expect(payloadJson).not.toContain('secret-client');
    expect(payloadJson).not.toContain('payments-core');
    expect(payload.github.topRepositories[0].name).toBe('repo-1');
    expect(payloadHash).toMatch(/^[0-9a-f]{64}$/);

    const md = synthesizeLocalSummary(payload);
    expect(md).toContain('**18 commits**');
    expect(md).toContain('`repo-1`');
    expect(md).not.toContain('secret-client');
  });

  it('blocks private/non-HTTPS external AI endpoints', () => {
    expect(() => validateSafeAiEndpointUrl('http://api.openai.com/v1/chat/completions')).toThrow();
    expect(() => validateSafeAiEndpointUrl('https://127.0.0.1/v1/chat')).toThrow();
    expect(() => validateSafeAiEndpointUrl('https://169.254.169.254/latest')).toThrow();
    expect(
      validateSafeAiEndpointUrl('https://api.openai.com/v1/chat/completions').hostname,
    ).toBe('api.openai.com');
  });
});

describe('AiSummariesService opt-in, preview-hash confirmation & cross-tenant isolation', () => {
  const userA = new Types.ObjectId().toString();
  const userB = new Types.ObjectId().toString();
  const summaryIdA = new Types.ObjectId();

  function buildService(
    optInByUser: Record<string, boolean>,
    providerEnv?: { url?: string; apiKey?: string; model?: string },
  ) {
    const saved: Array<Record<string, unknown>> = [
      {
        _id: summaryIdA,
        userId: new Types.ObjectId(userA),
        scope: 'weekly_recap',
        days: 7,
        providerMode: 'local',
        modelName: 'devtrack-local-synthesizer-v1',
        payloadHash: 'a'.repeat(64),
        payloadSnapshot: {
          schemaVersion: '1.0',
          scope: 'weekly_recap',
          windowDays: 7,
          periodStart: '2026-12-16',
          periodEnd: '2026-12-23',
          github: { commits: 5, prsMerged: 1, issuesClosed: 0, reviews: 2, topRepositories: [] },
          productivity: {
            trackedProductiveHours: 10,
            manualHours: 0,
            distractingHours: 1,
            avgFocusScore: 90,
            activeDays: 4,
          },
        },
        summaryMarkdown: '## Recap',
        createdAt: new Date(),
      },
    ];

    const summaryModel = {
      find: vi.fn((q: { userId: Types.ObjectId }) => ({
        sort: () => ({
          limit: () => ({
            lean: () => ({
              exec: async () => saved.filter((s) => String(s.userId) === String(q.userId)),
            }),
          }),
        }),
      })),
      create: vi.fn(async (doc: Record<string, unknown>) => ({
        ...doc,
        _id: new Types.ObjectId(),
        createdAt: new Date(),
      })),
      findOneAndDelete: vi.fn((q: { _id: Types.ObjectId; userId: Types.ObjectId }) => ({
        exec: async () =>
          saved.find(
            (s) => String(s._id) === String(q._id) && String(s.userId) === String(q.userId),
          ) ?? null,
      })),
    };

    const prefModel = {
      findOne: vi.fn((q: { userId: Types.ObjectId }) => ({
        lean: () => ({
          exec: async () => ({
            userId: q.userId,
            optInAiSummaries: Boolean(optInByUser[String(q.userId)]),
            timezone: 'UTC',
          }),
        }),
      })),
    };

    const emptyFind = () => ({
      select: () => ({ lean: () => ({ exec: async () => [] }) }),
      sort: () => ({ limit: () => ({ lean: () => ({ exec: async () => [] }) }) }),
    });

    const commitModel = {
      find: vi.fn(() => ({
        select: () => ({
          lean: () => ({
            exec: async () => [{ repositoryName: 'private/alpha' }],
          }),
        }),
      })),
    };
    const countZero = { countDocuments: vi.fn(async () => 0) };
    const rollupModel = { find: vi.fn(emptyFind) };
    const ideModel = { find: vi.fn(emptyFind) };
    const calendarEventModel = { find: vi.fn(emptyFind) };
    const auditService = { record: vi.fn(async () => undefined) };
    const configService = {
      get: vi.fn((key: string) => {
        if (key === 'AI_SUMMARY_API_URL') return providerEnv?.url;
        if (key === 'AI_SUMMARY_API_KEY') return providerEnv?.apiKey;
        if (key === 'AI_SUMMARY_MODEL') return providerEnv?.model;
        return undefined;
      }),
    };

    return new AiSummariesService(
      summaryModel as never,
      prefModel as never,
      commitModel as never,
      countZero as never,
      countZero as never,
      countZero as never,
      rollupModel as never,
      ideModel as never,
      calendarEventModel as never,
      auditService as never,
      configService as never,
    );
  }

  it('rejects generation when optInAiSummaries is false', async () => {
    const svc = buildService({ [userA]: false });
    const preview = await svc.previewSummary(userA, { scope: 'weekly_recap', days: 7 });
    await expect(
      svc.generateSummary(userA, {
        scope: 'weekly_recap',
        days: 7,
        confirmPreviewHash: preview.payloadHash,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects generation when confirmPreviewHash does not match exact previewed payload', async () => {
    const svc = buildService({ [userA]: true });
    await expect(
      svc.generateSummary(userA, {
        scope: 'weekly_recap',
        days: 7,
        confirmPreviewHash: '0'.repeat(64),
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('sends ONLY the exact previewed sanitized JSON payload to an external provider when approved', async () => {
    const svc = buildService(
      { [userA]: true },
      {
        url: 'https://api.openai.com/v1/chat/completions',
        apiKey: 'sk-test-token',
        model: 'gpt-4o-mini',
      },
    );
    const preview = await svc.previewSummary(userA, {
      scope: 'standup_brief',
      days: 7,
      maskRepoNames: true,
    });

    const mockFetch = vi.fn(async (_url: string, init?: RequestInit) => {
      const sentBody = JSON.parse(String(init?.body)) as {
        messages: Array<{ content: string }>;
      };
      expect(sentBody.messages[1].content).toBe(preview.payloadJson);
      expect(sentBody.messages[1].content).not.toContain('private/alpha');
      return new Response(
        JSON.stringify({ choices: [{ message: { content: '## AI Standup Summary' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    const generated = await svc.generateSummary(
      userA,
      {
        scope: 'standup_brief',
        days: 7,
        maskRepoNames: true,
        confirmPreviewHash: preview.payloadHash,
        providerMode: 'provider',
      },
      mockFetch as unknown as typeof fetch,
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(generated.providerMode).toBe('provider');
    expect(generated.summaryMarkdown).toBe('## AI Standup Summary');
  });

  it('prevents User B from listing or deleting User A saved AI summaries', async () => {
    const svc = buildService({ [userA]: true, [userB]: true });
    const listA = await svc.listSummaries(userA);
    const listB = await svc.listSummaries(userB);
    expect(listA.items).toHaveLength(1);
    expect(listB.items).toHaveLength(0);

    await expect(svc.deleteSummary(userB, summaryIdA.toString())).rejects.toThrow(
      NotFoundException,
    );
  });
});
