import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SyncLockService } from './sync-lock.service';

describe('SyncLockService (MongoDB distributed lease lock)', () => {
  const mockLockModel = {
    findOneAndUpdate: vi.fn(),
    updateOne: vi.fn(),
    deleteOne: vi.fn(),
  };

  let service: SyncLockService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new SyncLockService(mockLockModel as never);
  });

  it('acquires a lease when unlocked and releases it by ownerId', async () => {
    mockLockModel.findOneAndUpdate.mockImplementation((_filter, update) => ({
      exec: vi.fn().mockResolvedValue({
        lockKey: 'github:user-1',
        ownerId: update.$set.ownerId,
      }),
    }));
    mockLockModel.deleteOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ deletedCount: 1 }),
    });

    const ownerId = await service.acquireLease('github:user-1', 60_000);
    expect(ownerId).toBeTruthy();

    await service.releaseLease('github:user-1', ownerId!);
    expect(mockLockModel.deleteOne).toHaveBeenCalledWith({
      lockKey: 'github:user-1',
      ownerId,
    });
  });

  it('returns null when another worker holds an active lease (E11000)', async () => {
    mockLockModel.findOneAndUpdate.mockReturnValue({
      exec: vi.fn().mockRejectedValue({ code: 11000 }),
    });

    const ownerId = await service.acquireLease('github:user-1', 60_000);
    expect(ownerId).toBeNull();
  });

  it('renews an active lease only for the matching ownerId and unexpired expiresAt', async () => {
    mockLockModel.updateOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ modifiedCount: 1 }),
    });

    const renewed = await service.renewLease('github:user-1', 'owner-a', 120_000);
    expect(renewed).toBe(true);
    expect(mockLockModel.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({
        lockKey: 'github:user-1',
        ownerId: 'owner-a',
        expiresAt: expect.objectContaining({ $gt: expect.any(Date) }),
      }),
      expect.objectContaining({
        $set: expect.objectContaining({ expiresAt: expect.any(Date) }),
      }),
    );
  });

  it('returns false when renewing an expired or stolen lease', async () => {
    mockLockModel.updateOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ modifiedCount: 0 }),
    });

    const renewed = await service.renewLease('github:user-1', 'stale-owner', 120_000);
    expect(renewed).toBe(false);
  });
});
