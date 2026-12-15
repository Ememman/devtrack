import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from './user.schema';

export type AuditLogDocument = HydratedDocument<AuditLog>;
export type WebhookDeliveryDocument = HydratedDocument<WebhookDelivery>;

@Schema({ collection: 'auditlogs', timestamps: { createdAt: true, updatedAt: false } })
export class AuditLog {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, index: true })
  action!: string;

  @Prop({ type: Object, default: {} })
  metadata!: Record<string, unknown>;

  @Prop({ required: false })
  ipAddress?: string;

  @Prop({ required: false })
  userAgent?: string;

  createdAt!: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ userId: 1, createdAt: -1 });
// Retain audit logs for 180 days automatically
AuditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 180 * 24 * 60 * 60 });

@Schema({ collection: 'webhookdeliveries', timestamps: { createdAt: true, updatedAt: false } })
export class WebhookDelivery {
  @Prop({ required: true, unique: true })
  deliveryId!: string;

  @Prop({ required: true })
  source!: string;

  @Prop({ required: true })
  eventType!: string;

  createdAt!: Date;
}

export const WebhookDeliverySchema = SchemaFactory.createForClass(WebhookDelivery);
// Retain webhook delivery IDs for 30 days to guarantee idempotency
WebhookDeliverySchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });
