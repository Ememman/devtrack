import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Notification, NotificationDocument } from '../schemas';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
  ) {}

  async create(
    userId: string | Types.ObjectId,
    title: string,
    message: string,
    level: 'info' | 'success' | 'warning' | 'error' = 'info',
  ) {
    return this.notificationModel.create({
      userId: typeof userId === 'string' ? new Types.ObjectId(userId) : userId,
      title,
      message,
      level,
      read: false,
    });
  }

  async list(userId: string) {
    const userObjId = new Types.ObjectId(userId);
    const [items, unreadCount] = await Promise.all([
      this.notificationModel
        .find({ userId: userObjId })
        .sort({ createdAt: -1 })
        .limit(30)
        .lean()
        .exec(),
      this.notificationModel.countDocuments({ userId: userObjId, read: false }),
    ]);

    return {
      items: items.map((n) => ({
        id: n._id.toString(),
        title: n.title,
        message: n.message,
        level: n.level,
        read: n.read,
        createdAt: (n as unknown as { createdAt?: Date }).createdAt?.toISOString() ?? new Date().toISOString(),
      })),
      unreadCount,
    };
  }

  async markRead(userId: string, id: string) {
    if (Types.ObjectId.isValid(id)) {
      await this.notificationModel.updateOne(
        { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
        { $set: { read: true } },
      );
    }
    return { read: true };
  }

  async markAllRead(userId: string) {
    await this.notificationModel.updateMany(
      { userId: new Types.ObjectId(userId), read: false },
      { $set: { read: true } },
    );
    return { readAll: true };
  }
}
