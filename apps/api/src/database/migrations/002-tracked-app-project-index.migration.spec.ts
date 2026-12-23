import { describe, expect, it, vi } from 'vitest';
import { migration002TrackedAppProjectIndex } from './002-tracked-app-project-index.migration';

describe('DATA-01: migration002TrackedAppProjectIndex', () => {
  it('drops legacy 3-field unique index and creates 4-field unique index with projectId', async () => {
    const dropIndex = vi.fn().mockResolvedValue(undefined);
    const createIndex = vi.fn().mockResolvedValue('userId_1_kind_1_identifier_1_projectId_1');
    const indexes = vi.fn().mockResolvedValue([
      { name: '_id_', key: { _id: 1 } },
      { name: 'userId_1_kind_1_identifier_1', key: { userId: 1, kind: 1, identifier: 1 }, unique: true },
    ]);

    const connection = {
      collection: vi.fn(() => ({ indexes, dropIndex, createIndex })),
    };

    await migration002TrackedAppProjectIndex.up(connection as never);

    expect(dropIndex).toHaveBeenCalledWith('userId_1_kind_1_identifier_1');
    expect(createIndex).toHaveBeenCalledWith(
      { userId: 1, kind: 1, identifier: 1, projectId: 1 },
      { unique: true },
    );
  });

  it('is idempotent when legacy index is already dropped and new index already exists', async () => {
    const dropIndex = vi.fn();
    const createIndex = vi.fn();
    const indexes = vi.fn().mockResolvedValue([
      { name: '_id_', key: { _id: 1 } },
      {
        name: 'userId_1_kind_1_identifier_1_projectId_1',
        key: { userId: 1, kind: 1, identifier: 1, projectId: 1 },
        unique: true,
      },
    ]);

    const connection = {
      collection: vi.fn(() => ({ indexes, dropIndex, createIndex })),
    };

    await migration002TrackedAppProjectIndex.up(connection as never);

    expect(dropIndex).not.toHaveBeenCalled();
    expect(createIndex).not.toHaveBeenCalled();
  });

  it('reverts cleanly in down()', async () => {
    const dropIndex = vi.fn().mockResolvedValue(undefined);
    const createIndex = vi.fn().mockResolvedValue('userId_1_kind_1_identifier_1');
    const indexes = vi.fn().mockResolvedValue([
      { name: '_id_', key: { _id: 1 } },
      {
        name: 'userId_1_kind_1_identifier_1_projectId_1',
        key: { userId: 1, kind: 1, identifier: 1, projectId: 1 },
        unique: true,
      },
    ]);

    const connection = {
      collection: vi.fn(() => ({ indexes, dropIndex, createIndex })),
    };

    await migration002TrackedAppProjectIndex.down(connection as never);

    expect(dropIndex).toHaveBeenCalledWith('userId_1_kind_1_identifier_1_projectId_1');
    expect(createIndex).toHaveBeenCalledWith(
      { userId: 1, kind: 1, identifier: 1 },
      { unique: true },
    );
  });
});
