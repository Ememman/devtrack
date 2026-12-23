import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { buildCsv, escapeCsvCell } from './csv.util';
import { SettingsController } from './settings.controller';

function makeInMemoryModel(modelName: string, hasUserId = true, initialDocs: Array<Record<string, unknown>> = []) {
  const docs = [...initialDocs];
  return {
    modelName,
    docs,
    schema: {
      path: (field: string) => (field === 'userId' && hasUserId ? { path: 'userId' } : undefined),
    },
    deleteMany: vi.fn((filter: { userId?: Types.ObjectId }) => ({
      exec: async () => {
        const target = filter.userId?.toString();
        let deletedCount = 0;
        for (let i = docs.length - 1; i >= 0; i--) {
          if (String(docs[i].userId) === target) {
            docs.splice(i, 1);
            deletedCount++;
          }
        }
        return { deletedCount };
      },
    })),
    deleteOne: vi.fn((filter: { _id?: Types.ObjectId }) => ({
      exec: async () => {
        const target = filter._id?.toString();
        const idx = docs.findIndex((d) => String(d._id) === target);
        if (idx >= 0) {
          docs.splice(idx, 1);
          return { deletedCount: 1 };
        }
        return { deletedCount: 0 };
      },
    })),
    findById: vi.fn((id: Types.ObjectId) => ({
      lean: () => ({
        exec: async () => docs.find((d) => String(d._id) === id.toString()) ?? null,
      }),
    })),
    findOne: vi.fn((filter: { userId?: Types.ObjectId }) => ({
      lean: () => ({
        exec: async () =>
          docs.find((d) => String(d.userId) === filter.userId?.toString()) ?? null,
      }),
    })),
    find: vi.fn((filter: { userId?: Types.ObjectId }) => {
      const matched = () =>
        docs.filter((d) => String(d.userId) === filter.userId?.toString());
      const chain = {
        sort: () => chain,
        limit: () => chain,
        select: () => chain,
        lean: () => ({ exec: async () => matched() }),
      };
      return chain;
    }),
  };
}

describe('Privacy Compliance — Cascade Deletion, Export Completeness & CSV Safety', () => {
  const userAId = new Types.ObjectId();
  const userBId = new Types.ObjectId();

  function buildController() {
    const userModel = makeInMemoryModel('User', false, [
      {
        _id: userAId,
        email: 'a@devtrack.dev',
        passwordHash: 'scrypt:secret-hash',
        totpSecretEncrypted: 'v1:secret',
        totpRecoveryCodeHashes: ['hash1'],
      },
      { _id: userBId, email: 'b@devtrack.dev' },
    ]);

    const scopedNames = [
      'UserPreference',
      'Session',
      'Repository',
      'Project',
      'JournalEntry',
      'Goal',
      'ActivitySegment',
      'DailyProductivityRollup',
      'AuditLog',
      'Device',
      'ApiKey',
      'WrappedShareLink',
      'Commit',
      'GitHubAccount',
      'TrackingSchedule',
      'TrackedApplication',
    ] as const;

    const models: Record<string, ReturnType<typeof makeInMemoryModel>> = {
      User: userModel,
    };
    for (const name of scopedNames) {
      models[name] = makeInMemoryModel(name, true, [
        { _id: new Types.ObjectId(), userId: userAId, label: `${name}-A` },
        { _id: new Types.ObjectId(), userId: userBId, label: `${name}-B` },
      ]);
    }

    const connection = { models } as any;
    const auditService = { record: vi.fn().mockResolvedValue(undefined) } as any;
    const dataLifecycleService = {
      compactUserSegments: vi.fn().mockResolvedValue({
        skipped: false,
        dryRun: true,
        retentionDays: 180,
        cutoffDate: '2026-06-20T00:00:00.000Z',
        rolledUpDays: 4,
        softDeletedSegments: 12,
        deletedSegments: 0,
      }),
      invalidateAllRollupsForUser: vi.fn().mockResolvedValue(undefined),
    } as any;

    const authService = { verifyStepUp: vi.fn().mockResolvedValue(undefined) } as any;

    const controller = new SettingsController(
      connection,
      models.User as any,
      models.UserPreference as any,
      models.Session as any,
      models.Repository as any,
      models.Project as any,
      models.JournalEntry as any,
      models.Goal as any,
      models.ActivitySegment as any,
      models.ApiKey as any,
      models.Commit as any,
      models.GitHubAccount as any,
      models.Device as any,
      models.TrackingSchedule as any,
      models.TrackedApplication as any,
      auditService,
      dataLifecycleService,
      authService,
    );

    return { controller, models, auditService, dataLifecycleService };
  }

  it('rejects account deletion when DELETE confirmation is missing or wrong', async () => {
    const { controller, models } = buildController();
    const res = { clearCookie: vi.fn() } as any;
    const req = { headers: {}, query: {} } as any;

    await expect(
      controller.deleteAccount({ userId: userAId.toString() } as any, {}, req, res),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      controller.deleteAccount({ userId: userAId.toString() } as any, { confirmation: 'delete' }, req, res),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(models.User.docs).toHaveLength(2);
    expect(models.ActivitySegment.docs).toHaveLength(2);
  });

  it('cascade-deletes all User A collections (segments, rollups, journal, projects, audit logs, devices, keys, sessions, share links) while leaving User B intact', async () => {
    const { controller, models } = buildController();
    const res = { clearCookie: vi.fn() } as any;
    const req = { headers: {}, query: {} } as any;

    const result = await controller.deleteAccount(
      { userId: userAId.toString() } as any,
      { confirmation: 'DELETE' },
      req,
      res,
    );

    expect(result.deleted).toBe(true);
    expect(result.collectionsCleared).toBe(17);
    expect(result.clearedModels).toEqual(
      expect.arrayContaining([
        'ActivitySegment',
        'DailyProductivityRollup',
        'JournalEntry',
        'Project',
        'AuditLog',
        'Device',
        'ApiKey',
        'Session',
        'WrappedShareLink',
        'User',
      ]),
    );

    for (const [name, model] of Object.entries(models)) {
      expect(model.docs, `Collection ${name} should only retain User B`).toHaveLength(1);
      const remainingOwner =
        name === 'User' ? String(model.docs[0]._id) : String(model.docs[0].userId);
      expect(remainingOwner).toBe(userBId.toString());
    }

    expect(res.clearCookie).toHaveBeenCalledTimes(2);
  });

  it('exports all user datasets completely and strips secret fields from account', async () => {
    const { controller } = buildController();
    const exported = await controller.exportData(
      { userId: userAId.toString() } as any,
      { headers: {}, query: {} } as any,
    );

    expect(exported.exportSchemaVersion).toBe('1.1');
    expect(exported.account).toBeTruthy();
    expect((exported.account as Record<string, unknown>).passwordHash).toBeUndefined();
    expect((exported.account as Record<string, unknown>).totpSecretEncrypted).toBeUndefined();
    expect((exported.account as Record<string, unknown>).totpRecoveryCodeHashes).toBeUndefined();

    expect(exported.activitySegments).toHaveLength(1);
    expect(exported.dailyRollups).toHaveLength(1);
    expect(exported.projects).toHaveLength(1);
    expect(exported.journalEntries).toHaveLength(1);
    expect(exported.devices).toHaveLength(1);
    expect(exported.apiKeys).toHaveLength(1);
    expect(exported.auditLogs).toHaveLength(1);
    expect(exported.wrappedShareLinks).toHaveLength(1);
  });

  it('runs retention compaction dry-run without logging a destructive compaction audit entry', async () => {
    const { controller, auditService, dataLifecycleService } = buildController();
    const preview = await controller.runRetentionCompaction(
      { userId: userAId.toString() } as any,
      'true',
      '7',
    );

    expect(preview.dryRun).toBe(true);
    expect(dataLifecycleService.compactUserSegments).toHaveBeenCalledWith(
      userAId.toString(),
      expect.any(Date),
      { dryRun: true, softDeleteGraceDays: 7 },
    );
    expect(auditService.record).not.toHaveBeenCalled();
  });

  it('neutralizes leading-whitespace CSV formula payloads in addition to direct prefixes', () => {
    expect(escapeCsvCell('  =HYPERLINK("http://evil.example","click")')).toBe(
      `"'  =HYPERLINK(""http://evil.example"",""click"")"`,
    );
    expect(escapeCsvCell(' +1+2')).toBe("' +1+2");
    const csv = buildCsv(['title'], [{ title: '\t@SUM(A1:A9)' }]);
    expect(csv).toBe(`title\r\n'\t@SUM(A1:A9)`);
  });

  it('PRIV-01: marks JSON export truncation metadata when total rows exceed cap', async () => {
    const { controller, models } = buildController();
    (models.ActivitySegment as unknown as { countDocuments: ReturnType<typeof vi.fn> }).countDocuments =
      vi.fn().mockResolvedValue(6200);
    (models.AuditLog as unknown as { countDocuments: ReturnType<typeof vi.fn> }).countDocuments =
      vi.fn().mockResolvedValue(1);

    const exported = (await controller.exportData(
      { userId: userAId.toString() } as any,
      { headers: {}, query: {} } as any,
    )) as Record<string, unknown>;

    expect(exported.truncation).toEqual({
      truncated: true,
      activitySegments: { returned: 1, total: 6200, limit: 5000, truncated: true },
      auditLogs: { returned: 1, total: 1, limit: 500, truncated: false },
    });
  });

  it('PRIV-01: sets X-Export-Truncated, X-Export-Returned, and X-Export-Total headers on CSV export', async () => {
    const { controller, models } = buildController();
    (models.ActivitySegment as unknown as { countDocuments: ReturnType<typeof vi.fn> }).countDocuments =
      vi.fn().mockResolvedValue(7500);

    const headers: Record<string, string> = {};
    const res = {
      setHeader: vi.fn((k: string, v: string) => {
        headers[k.toLowerCase()] = v;
      }),
      send: vi.fn(),
    } as any;

    await controller.exportCsv(
      { userId: userAId.toString() } as any,
      'segments',
      { headers: {}, query: {} } as any,
      res,
    );

    expect(headers['x-export-truncated']).toBe('true');
    expect(headers['x-export-returned']).toBe('1');
    expect(headers['x-export-total']).toBe('7500');
  });
});
