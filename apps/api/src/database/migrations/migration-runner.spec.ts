import { describe, expect, it, vi } from 'vitest';
import { migration001EnsureDefaults } from './001-ensure-indexes-and-defaults.migration';
import { MigrationRunner, type DbMigration } from './migration-runner';

describe('MigrationRunner & built-in migrations', () => {
  function makeMockConnection() {
    const appliedDocs: Array<{ id: string; description: string; appliedAt: Date }> = [];
    const updateCalls: Array<{ collection: string; filter: unknown; update: unknown }> = [];

    const connection = {
      collection: vi.fn((name: string) => {
        if (name === '_migrations') {
          return {
            find: () => ({
              project: () => ({
                toArray: async () => appliedDocs.map((d) => ({ id: d.id })),
              }),
            }),
            insertOne: vi.fn(async (doc: { id: string; description: string; appliedAt: Date }) => {
              appliedDocs.push(doc);
            }),
            deleteOne: vi.fn(async (filter: { id: string }) => {
              const idx = appliedDocs.findIndex((d) => d.id === filter.id);
              if (idx >= 0) appliedDocs.splice(idx, 1);
            }),
          };
        }
        return {
          updateMany: vi.fn(async (filter: unknown, update: unknown) => {
            updateCalls.push({ collection: name, filter, update });
            return { modifiedCount: 1 };
          }),
        };
      }),
    };

    return { connection, appliedDocs, updateCalls };
  }

  it('runs pending migrations once and skips them on subsequent runs (idempotent)', async () => {
    const { connection, appliedDocs } = makeMockConnection();
    const runner = new MigrationRunner(connection as never);

    const upSpy = vi.fn().mockResolvedValue(undefined);
    const downSpy = vi.fn().mockResolvedValue(undefined);
    const m1: DbMigration = {
      id: '900-test-migration',
      description: 'Test migration',
      up: upSpy,
      down: downSpy,
    };

    const first = await runner.runUp([m1]);
    expect(first).toEqual({ applied: ['900-test-migration'], skipped: [] });
    expect(upSpy).toHaveBeenCalledTimes(1);
    expect(appliedDocs).toHaveLength(1);

    const second = await runner.runUp([m1]);
    expect(second).toEqual({ applied: [], skipped: ['900-test-migration'] });
    expect(upSpy).toHaveBeenCalledTimes(1);

    const reverted = await runner.runDown(m1);
    expect(reverted).toEqual({ reverted: true });
    expect(downSpy).toHaveBeenCalledTimes(1);
    expect(appliedDocs).toHaveLength(0);

    const secondRevert = await runner.runDown(m1);
    expect(secondRevert).toEqual({ reverted: false });
  });

  it('migration001EnsureDefaults backfills default flags across activitysegments, dailyproductivityrollups, and githubaccounts', async () => {
    const { connection, updateCalls } = makeMockConnection();
    const runner = new MigrationRunner(connection as never);

    const res = await runner.runUp([migration001EnsureDefaults]);
    expect(res.applied).toEqual(['001-ensure-defaults']);
    expect(updateCalls.map((c) => c.collection)).toEqual([
      'activitysegments',
      'dailyproductivityrollups',
      'githubaccounts',
    ]);
  });
});
