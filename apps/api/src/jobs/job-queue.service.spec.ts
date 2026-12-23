import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { computeRetryBackoffMs, JobQueueService } from './job-queue.service';

describe('JobQueueService (MongoDB durable queue with retries & dead-letter)', () => {
  it('enqueues idempotently and deduplicates duplicate idempotencyKey (Mongo 11000)', async () => {
    const existingId = new Types.ObjectId();
    const jobModel = {
      create: vi
        .fn()
        .mockResolvedValueOnce({ _id: existingId })
        .mockRejectedValueOnce({ code: 11000 }),
      findOne: vi.fn().mockReturnValue({
        select: () => ({ lean: () => ({ exec: async () => ({ _id: existingId }) }) }),
      }),
    };

    const queue = new JobQueueService(jobModel as never);
    const first = await queue.enqueue('github.sync', { userId: 'u1' }, { idempotencyKey: 'sync-u1-1' });
    const second = await queue.enqueue('github.sync', { userId: 'u1' }, { idempotencyKey: 'sync-u1-1' });

    expect(first).toEqual({ id: existingId.toString(), deduplicated: false });
    expect(second).toEqual({ id: existingId.toString(), deduplicated: true });
  });

  it('retries with exponential backoff before moving to dead_letter after maxAttempts', async () => {
    const jobId = new Types.ObjectId();
    const updateOne = vi.fn().mockReturnValue({ exec: async () => ({ modifiedCount: 1 }) });
    const findById = vi
      .fn()
      .mockReturnValueOnce({ lean: () => ({ exec: async () => ({ _id: jobId, type: 'github.sync', attempts: 1, maxAttempts: 3 }) }) })
      .mockReturnValueOnce({ lean: () => ({ exec: async () => ({ _id: jobId, type: 'github.sync', attempts: 3, maxAttempts: 3 }) }) });

    const queue = new JobQueueService({ findById, updateOne } as never);

    const retryRes = await queue.fail(jobId.toString(), new Error('GitHub 502 Bad Gateway'));
    expect(retryRes.status).toBe('queued');
    expect(retryRes.nextRunAt).toBeInstanceOf(Date);

    const dlqRes = await queue.fail(jobId.toString(), new Error('GitHub 502 persistent'));
    expect(dlqRes.status).toBe('dead_letter');
    expect(updateOne).toHaveBeenLastCalledWith(
      { _id: jobId },
      expect.objectContaining({
        $set: expect.objectContaining({ status: 'dead_letter' }),
      }),
    );
  });

  it('requeues a dead_letter job back to queued with attempts reset to 0', async () => {
    const jobId = new Types.ObjectId();
    const updateOne = vi.fn().mockReturnValue({ exec: async () => ({ modifiedCount: 1 }) });
    const queue = new JobQueueService({ updateOne } as never);

    const ok = await queue.requeueDeadLetter(jobId.toString());
    expect(ok).toBe(true);
    expect(updateOne).toHaveBeenCalledWith(
      { _id: jobId, status: 'dead_letter' },
      expect.objectContaining({
        $set: expect.objectContaining({ status: 'queued', attempts: 0 }),
      }),
    );
  });

  it('caps exponential retry backoff at 30 minutes', () => {
    expect(computeRetryBackoffMs(1, 0)).toBe(15_000);
    expect(computeRetryBackoffMs(2, 0)).toBe(30_000);
    expect(computeRetryBackoffMs(20, 1)).toBe(30 * 60_000);
  });
});
