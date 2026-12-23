import { UnauthorizedException } from '@nestjs/common';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { IdeTelemetryService, sanitizeWorkspaceBasename } from './ide-telemetry.service';

describe('IdeTelemetryService (opt-in gating, privacy basename, PAT scope & user isolation)', () => {
  const userAId = new Types.ObjectId();
  const userBId = new Types.ObjectId();

  it('strips full local paths to workspace folder basename only', () => {
    expect(sanitizeWorkspaceBasename('C:\\Users\\Admin\\PROJ\\devtrack')).toBe('devtrack');
    expect(sanitizeWorkspaceBasename('/home/alice/code/secret-app/')).toBe('secret-app');
  });

  it('drops IDE telemetry batches when optInIdeTelemetry is false or consent is missing', async () => {
    const ideSegmentModel = { updateOne: vi.fn() };
    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        select: () => ({
          lean: () => ({
            exec: async () => ({ trackingConsentAcceptedAt: null, optInIdeTelemetry: false }),
          }),
        }),
      }),
    };

    const service = new IdeTelemetryService(
      ideSegmentModel as never,
      prefModel as never,
      {} as never,
      {} as never,
    );

    const res = await service.ingestBatch(userAId.toString(), [
      {
        segmentId: 'ide-1',
        workspaceName: 'C:\\Users\\Admin\\PROJ\\devtrack',
        language: 'typescript',
        branch: 'main',
        startedAt: '2026-12-23T02:00:00.000Z',
        endedAt: '2026-12-23T02:05:00.000Z',
        durationSeconds: 300,
      },
    ]);

    expect(res).toEqual({ received: 1, inserted: 0, skippedOptIn: true });
    expect(ideSegmentModel.updateOne).not.toHaveBeenCalled();
  });

  it('rejects PAT tokens lacking write:ide scope', async () => {
    const apiKeyModel = {
      findOne: vi.fn().mockReturnValue({
        lean: () => ({
          exec: async () => ({
            _id: new Types.ObjectId(),
            userId: userAId,
            scopes: ['read:stats'],
            expiresAt: null,
          }),
        }),
      }),
    };

    const service = new IdeTelemetryService(
      {} as never,
      {} as never,
      {} as never,
      apiKeyModel as never,
    );

    await expect(
      service.authenticatePatForIdeWrite('dt_pat_0123456789abcdef0123456789abcdef'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('isolates summary queries strictly by authenticated userId (User A never sees User B data)', async () => {
    const docs = [
      {
        userId: userAId,
        workspaceName: 'devtrack',
        language: 'typescript',
        branch: 'feat/ide',
        durationSeconds: 1200,
      },
      {
        userId: userBId,
        workspaceName: 'user-b-secret',
        language: 'rust',
        branch: 'private-b',
        durationSeconds: 9999,
      },
    ];

    const ideSegmentModel = {
      find: vi.fn((filter: { userId: Types.ObjectId }) => ({
        lean: () => ({
          exec: async () => docs.filter((d) => d.userId.equals(filter.userId)),
        }),
      })),
    };
    const prefModel = {
      findOne: vi.fn().mockReturnValue({
        select: () => ({
          lean: () => ({
            exec: async () => ({
              trackingConsentAcceptedAt: new Date(),
              optInIdeTelemetry: true,
            }),
          }),
        }),
      }),
    };

    const service = new IdeTelemetryService(
      ideSegmentModel as never,
      prefModel as never,
      {} as never,
      {} as never,
    );

    const summaryA = await service.getSummary(userAId.toString(), 7);
    expect(summaryA.totalSeconds).toBe(1200);
    expect(summaryA.byProject.map((p) => p.name)).toEqual(['devtrack']);
    expect(summaryA.byLanguage.map((l) => l.name)).toEqual(['typescript']);
    expect(summaryA.byBranch.map((b) => b.name)).toEqual(['feat/ide']);
  });
});
