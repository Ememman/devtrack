import type { Connection } from 'mongoose';

export interface DbMigration {
  id: string;
  description: string;
  up(connection: Connection): Promise<void>;
  down(connection: Connection): Promise<void>;
}

const MIGRATIONS_COLLECTION = '_migrations';

/**
 * Idempotent, reversible MongoDB migration runner backed by `_migrations` collection.
 */
export class MigrationRunner {
  constructor(private readonly connection: Connection) {}

  async getAppliedIds(): Promise<Set<string>> {
    const col = this.connection.collection(MIGRATIONS_COLLECTION);
    const docs = await col.find({}).project({ id: 1 }).toArray();
    return new Set(docs.map((d) => String(d.id)));
  }

  async runUp(migrations: DbMigration[]): Promise<{ applied: string[]; skipped: string[] }> {
    const col = this.connection.collection(MIGRATIONS_COLLECTION);
    const appliedSet = await this.getAppliedIds();
    const applied: string[] = [];
    const skipped: string[] = [];

    for (const m of migrations) {
      if (appliedSet.has(m.id)) {
        skipped.push(m.id);
        continue;
      }
      await m.up(this.connection);
      await col.insertOne({
        id: m.id,
        description: m.description,
        appliedAt: new Date(),
      });
      applied.push(m.id);
    }

    return { applied, skipped };
  }

  async runDown(migration: DbMigration): Promise<{ reverted: boolean }> {
    const col = this.connection.collection(MIGRATIONS_COLLECTION);
    const appliedSet = await this.getAppliedIds();
    if (!appliedSet.has(migration.id)) {
      return { reverted: false };
    }
    await migration.down(this.connection);
    await col.deleteOne({ id: migration.id });
    return { reverted: true };
  }
}
