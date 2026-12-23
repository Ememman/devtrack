import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { Model, Types } from 'mongoose';
import { scrubSensitiveString } from '../common/observability/log-scrubber.util';
import { metricsRegistry } from '../common/observability/metrics.registry';
import { sendSyncFailureAlert } from '../common/observability/sync-alert.util';
import { BackgroundJob, BackgroundJobDocument } from '../schemas/background-job.schema';

export interface EnqueueJobOptions {
  maxAttempts?: number;
  delayMs?: number;
  idempotencyKey?: string;
}

export interface JobQueuePort {
  enqueue(
    type: string,
    payload: Record<string, unknown>,
    opts?: EnqueueJobOptions,
  ): Promise<{ id: string; deduplicated: boolean }>;
  claimNext(types?: string[], leaseMs?: number): Promise<BackgroundJobDocument | null>;
  complete(jobId: string): Promise<void>;
  fail(jobId: string, error: unknown): Promise<{ status: 'queued' | 'dead_letter'; nextRunAt?: Date }>;
  requeueDeadLetter(jobId: string): Promise<boolean>;
  getStats(): Promise<{ queued: number; running: number; deadLetter: number }>;
}

export function computeRetryBackoffMs(attempt: number, jitterFactor = Math.random()): number {
  const baseMs = 15_000; // 15s
  const maxMs = 30 * 60_000; // 30m cap
  const exp = Math.min(maxMs, baseMs * Math.pow(2, Math.max(0, attempt - 1)));
  const jitter = Math.round(exp * 0.2 * Math.max(0, Math.min(1, jitterFactor)));
  return Math.min(maxMs, exp + jitter);
}

@Injectable()
export class JobQueueService implements JobQueuePort {
  private readonly logger = new Logger(JobQueueService.name);
  private readonly workerId = `api-${randomUUID().slice(0, 8)}`;

  constructor(
    @InjectModel(BackgroundJob.name)
    private readonly jobModel: Model<BackgroundJobDocument>,
  ) {}

  async enqueue(
    type: string,
    payload: Record<string, unknown>,
    opts: EnqueueJobOptions = {},
  ): Promise<{ id: string; deduplicated: boolean }> {
    const nextRunAt = new Date(Date.now() + Math.max(0, opts.delayMs ?? 0));
    const maxAttempts = Math.min(10, Math.max(1, opts.maxAttempts ?? 5));

    try {
      const created = await this.jobModel.create({
        type,
        payload,
        status: 'queued',
        attempts: 0,
        maxAttempts,
        nextRunAt,
        leaseExpiresAt: null,
        workerId: null,
        idempotencyKey: opts.idempotencyKey ?? null,
        lastError: null,
        completedAt: null,
        deadLetteredAt: null,
      });
      return { id: created._id.toString(), deduplicated: false };
    } catch (err) {
      if ((err as { code?: number })?.code === 11000 && opts.idempotencyKey) {
        const existing = await this.jobModel
          .findOne({ idempotencyKey: opts.idempotencyKey })
          .select({ _id: 1 })
          .lean()
          .exec();
        return { id: existing?._id?.toString() ?? '', deduplicated: true };
      }
      throw err;
    }
  }

  async claimNext(
    types?: string[],
    leaseMs = 5 * 60_000,
  ): Promise<BackgroundJobDocument | null> {
    const now = new Date();
    const leaseExpiresAt = new Date(now.getTime() + leaseMs);
    const typeFilter = types && types.length > 0 ? { type: { $in: types } } : {};

    return this.jobModel
      .findOneAndUpdate(
        {
          ...typeFilter,
          $or: [
            { status: 'queued', nextRunAt: { $lte: now } },
            // Recover jobs whose worker crashed before completing
            { status: 'running', leaseExpiresAt: { $lte: now } },
          ],
        },
        {
          $set: {
            status: 'running',
            workerId: this.workerId,
            leaseExpiresAt,
          },
          $inc: { attempts: 1 },
        },
        { sort: { nextRunAt: 1 }, new: true },
      )
      .exec();
  }

  async complete(jobId: string): Promise<void> {
    if (!Types.ObjectId.isValid(jobId)) return;
    await this.jobModel
      .updateOne(
        { _id: new Types.ObjectId(jobId) },
        {
          $set: {
            status: 'completed',
            completedAt: new Date(),
            leaseExpiresAt: null,
            lastError: null,
          },
        },
      )
      .exec();
  }

  async fail(
    jobId: string,
    error: unknown,
  ): Promise<{ status: 'queued' | 'dead_letter'; nextRunAt?: Date }> {
    const doc = await this.jobModel.findById(new Types.ObjectId(jobId)).lean().exec();
    const safeError = scrubSensitiveString(
      error instanceof Error ? error.message : String(error ?? 'Unknown job error'),
    ).slice(0, 500);

    const attempts = doc?.attempts ?? 1;
    const maxAttempts = doc?.maxAttempts ?? 5;

    if (attempts >= maxAttempts) {
      await this.jobModel
        .updateOne(
          { _id: new Types.ObjectId(jobId) },
          {
            $set: {
              status: 'dead_letter',
              deadLetteredAt: new Date(),
              leaseExpiresAt: null,
              lastError: safeError,
            },
          },
        )
        .exec();

      metricsRegistry.recordDeadLetterJob();
      this.logger.error(`Job ${jobId} (${doc?.type ?? 'unknown'}) moved to dead_letter after ${attempts} attempts: ${safeError}`);
      void sendSyncFailureAlert({
        source: `job:${doc?.type ?? 'unknown'}`,
        reason: `Moved to dead_letter after ${attempts} attempts: ${safeError}`,
        consecutiveFailures: attempts,
      });
      return { status: 'dead_letter' };
    }

    const backoffMs = computeRetryBackoffMs(attempts);
    const nextRunAt = new Date(Date.now() + backoffMs);

    await this.jobModel
      .updateOne(
        { _id: new Types.ObjectId(jobId) },
        {
          $set: {
            status: 'queued',
            nextRunAt,
            leaseExpiresAt: null,
            lastError: safeError,
          },
        },
      )
      .exec();

    return { status: 'queued', nextRunAt };
  }

  async requeueDeadLetter(jobId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(jobId)) return false;
    const res = await this.jobModel
      .updateOne(
        { _id: new Types.ObjectId(jobId), status: 'dead_letter' },
        {
          $set: {
            status: 'queued',
            attempts: 0,
            nextRunAt: new Date(),
            deadLetteredAt: null,
            leaseExpiresAt: null,
            lastError: null,
          },
        },
      )
      .exec();
    return (res.modifiedCount ?? 0) > 0;
  }

  async getStats(): Promise<{ queued: number; running: number; deadLetter: number }> {
    const [queued, running, deadLetter] = await Promise.all([
      this.jobModel.countDocuments({ status: 'queued' }),
      this.jobModel.countDocuments({ status: 'running' }),
      this.jobModel.countDocuments({ status: 'dead_letter' }),
    ]);
    return { queued, running, deadLetter };
  }
}
