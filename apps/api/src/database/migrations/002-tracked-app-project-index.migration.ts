import type { Connection } from 'mongoose';
import type { DbMigration } from './migration-runner';

const COLLECTION_NAME = 'trackedapplications';
const LEGACY_KEY_JSON = JSON.stringify({ userId: 1, kind: 1, identifier: 1 });
const NEW_KEY = { userId: 1, kind: 1, identifier: 1, projectId: 1 } as const;
const NEW_KEY_JSON = JSON.stringify(NEW_KEY);

export const migration002TrackedAppProjectIndex: DbMigration = {
  id: '002-tracked-app-project-index',
  description:
    'Replace legacy 3-field unique index (userId, kind, identifier) on trackedapplications with 4-field unique index including projectId',
  async up(connection: Connection): Promise<void> {
    const col = connection.collection(COLLECTION_NAME);
    const indexes = await col.indexes();

    const legacy = indexes.find((idx) => JSON.stringify(idx.key) === LEGACY_KEY_JSON);
    if (legacy?.name) {
      await col.dropIndex(legacy.name);
    }

    const alreadyHasNew = indexes.some((idx) => JSON.stringify(idx.key) === NEW_KEY_JSON);
    if (!alreadyHasNew) {
      await col.createIndex(NEW_KEY, { unique: true });
    }
  },
  async down(connection: Connection): Promise<void> {
    const col = connection.collection(COLLECTION_NAME);
    const indexes = await col.indexes();

    const current = indexes.find((idx) => JSON.stringify(idx.key) === NEW_KEY_JSON);
    if (current?.name) {
      await col.dropIndex(current.name);
    }

    const hasLegacy = indexes.some((idx) => JSON.stringify(idx.key) === LEGACY_KEY_JSON);
    if (!hasLegacy) {
      await col.createIndex({ userId: 1, kind: 1, identifier: 1 }, { unique: true });
    }
  },
};
