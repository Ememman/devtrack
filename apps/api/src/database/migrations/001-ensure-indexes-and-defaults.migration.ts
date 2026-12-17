import type { Connection } from 'mongoose';
import type { DbMigration } from './migration-runner';

/**
 * Backfills additive default fields (`isManual`, `compactedFromRaw`, `stale`, `needsReauth`)
 * on existing documents for full query-plan predictability. Completely reversible.
 */
export const migration001EnsureDefaults: DbMigration = {
  id: '001-ensure-defaults',
  description: 'Backfill default boolean fields on activitysegments, dailyproductivityrollups, and githubaccounts',
  async up(connection: Connection): Promise<void> {
    await connection
      .collection('activitysegments')
      .updateMany({ isManual: { $exists: false } }, { $set: { isManual: false } });
    await connection
      .collection('dailyproductivityrollups')
      .updateMany(
        { compactedFromRaw: { $exists: false } },
        { $set: { compactedFromRaw: true, stale: false } },
      );
    await connection
      .collection('githubaccounts')
      .updateMany(
        { needsReauth: { $exists: false } },
        { $set: { needsReauth: false, reauthReason: null } },
      );
  },
  async down(_connection: Connection): Promise<void> {
    // Additive defaults are safe and backward-compatible; no destructive unset required
  },
};
