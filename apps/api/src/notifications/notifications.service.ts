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
    meta?: { branch?: string; commitTitle?: string; repository?: string },
  ) {
    const userObjId =
      typeof userId === 'string' ? new Types.ObjectId(userId) : userId;

    // Prevent duplicate notifications with the same title + message for this user
    const existing = await this.notificationModel
      .findOne({ userId: userObjId, title, message })
      .sort({ createdAt: -1 })
      .exec();

    if (existing) {
      return existing;
    }

    return this.notificationModel.create({
      userId: userObjId,
      title,
      message,
      level,
      read: false,
      ...(meta ? { meta } : {}),
    });
  }

  async list(userId: string) {
    const userObjId = new Types.ObjectId(userId);
    const rawItems = await this.notificationModel
      .find({ userId: userObjId })
      .sort({ createdAt: -1 })
      .limit(60)
      .lean()
      .exec();

    // Collapse any previously stored duplicate (title + message) rows, keeping the newest one
    const seen = new Set<string>();
    const uniqueItems: typeof rawItems = [];
    const duplicateIds: Types.ObjectId[] = [];

    for (const item of rawItems) {
      const key = `${item.title}::${item.message}`;
      if (seen.has(key)) {
        duplicateIds.push(item._id as Types.ObjectId);
      } else {
        seen.add(key);
        uniqueItems.push(item);
      }
    }

    // Clean up stale duplicates in MongoDB so counts stay permanently accurate
    if (duplicateIds.length > 0) {
      void this.notificationModel
        .deleteMany({ _id: { $in: duplicateIds } })
        .exec()
        .catch(() => {});
    }

    const limited = uniqueItems.slice(0, 30);
    const unreadCount = limited.filter((n) => !n.read).length;

    return {
      items: limited.map((n) => ({
        id: n._id.toString(),
        title: n.title,
        message: n.message,
        level: n.level,
        read: n.read,
        branch: n.meta?.branch,
        commitTitle: n.meta?.commitTitle,
        repository: n.meta?.repository,
        createdAt:
          (n as unknown as { createdAt?: Date }).createdAt?.toISOString() ??
          new Date().toISOString(),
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

  async deleteOne(userId: string, id: string) {
    if (!Types.ObjectId.isValid(id)) {
      return { deleted: false };
    }
    const res = await this.notificationModel.deleteOne({
      _id: new Types.ObjectId(id),
      userId: new Types.ObjectId(userId),
    });
    return { deleted: (res.deletedCount ?? 0) > 0 };
  }

  async clearRead(userId: string) {
    const res = await this.notificationModel.deleteMany({
      userId: new Types.ObjectId(userId),
      read: true,
    });
    return { cleared: res.deletedCount ?? 0 };
  }
}
