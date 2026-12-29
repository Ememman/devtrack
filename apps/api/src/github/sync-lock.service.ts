import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { Model } from 'mongoose';
import { SyncLock, SyncLockDocument } from '../schemas/sync-lock.schema';

export interface DistributedLockPort {
  acquireLease(lockKey: string, ttlMs: number): Promise<string | null>;
  renewLease(lockKey: string, ownerId: string, ttlMs: number): Promise<boolean>;
  releaseLease(lockKey: string, ownerId: string): Promise<void>;
}

@Injectable()
export class SyncLockService implements DistributedLockPort {
  constructor(
    @InjectModel(SyncLock.name)
    private readonly lockModel: Model<SyncLockDocument>,
  ) {}

  async acquireLease(lockKey: string, ttlMs = 10 * 60_000): Promise<string | null> {
    const ownerId = randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlMs);

    try {
      const doc = await this.lockModel
        .findOneAndUpdate(
          {
            lockKey,
            $or: [{ expiresAt: { $lte: now } }, { expiresAt: { $exists: false } }],
          },
          { $set: { lockKey, ownerId, expiresAt } },
          { upsert: true, new: true },
        )
        .exec();

      return doc && doc.ownerId === ownerId ? ownerId : null;
    } catch (err) {
      if ((err as { code?: number })?.code === 11000) {
        return null;
      }
      throw err;
    }
  }

  async renewLease(
    lockKey: string,
    ownerId: string,
    ttlMs = 10 * 60_000,
  ): Promise<boolean> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlMs);
    const res = await this.lockModel
      .updateOne(
        { lockKey, ownerId, expiresAt: { $gt: now } },
        { $set: { expiresAt } },
      )
      .exec();
    return (res.modifiedCount ?? 0) > 0;
  }

  async releaseLease(lockKey: string, ownerId: string): Promise<void> {
    await this.lockModel.deleteOne({ lockKey, ownerId }).exec();
  }

  async getLeaseRemainingSeconds(lockKey: string): Promise<number> {
    const doc = await this.lockModel.findOne({ lockKey }).lean().exec();
    if (!doc?.expiresAt) return 0;
    const remainingMs = new Date(doc.expiresAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(remainingMs / 1000));
  }
}
