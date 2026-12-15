import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  AuditLog,
  AuditLogDocument,
  WebhookDelivery,
  WebhookDeliveryDocument,
} from '../schemas/audit-log.schema';

@Injectable()
export class AuditService {
  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditModel: Model<AuditLogDocument>,
    @InjectModel(WebhookDelivery.name)
    private readonly deliveryModel: Model<WebhookDeliveryDocument>,
  ) {}

  async record(params: {
    userId: string | Types.ObjectId;
    action: string;
    metadata?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    try {
      const userObjId =
        typeof params.userId === 'string'
          ? new Types.ObjectId(params.userId)
          : params.userId;
      await this.auditModel.create({
        userId: userObjId,
        action: params.action,
        metadata: params.metadata ?? {},
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      });
    } catch {
      // Audit logging must never crash primary user flows
    }
  }

  async listForUser(userId: string, limit = 40) {
    const rows = await this.auditModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .limit(Math.min(100, Math.max(1, limit)))
      .lean()
      .exec();

    return rows.map((r) => ({
      id: r._id.toString(),
      action: r.action,
      metadata: r.metadata ?? {},
      ipAddress: r.ipAddress ?? '—',
      userAgent: r.userAgent ?? '—',
      createdAt: r.createdAt.toISOString(),
    }));
  }

  /**
   * Atomically claims a webhook delivery ID. Returns `true` if this is the first time
   * we've seen `deliveryId`, or `false` if it was already processed (duplicate/replay).
   */
  async claimWebhookDelivery(
    deliveryId: string | undefined,
    source: string,
    eventType: string,
  ): Promise<boolean> {
    if (!deliveryId || !deliveryId.trim()) return true;
    try {
      await this.deliveryModel.create({
        deliveryId: deliveryId.trim(),
        source,
        eventType,
      });
      return true;
    } catch (err) {
      const code = (err as { code?: number })?.code;
      if (code === 11000) {
        return false;
      }
      return true;
    }
  }
}
