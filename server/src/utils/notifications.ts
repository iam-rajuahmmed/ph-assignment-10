import mongoose from 'mongoose';
import { Notification, NotificationType } from '../models/Notification';

interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedRequestId?: string | null;
}

export async function createNotification(input: CreateNotificationInput): Promise<void> {
  try {
    await Notification.create({
      userId: input.userId,
      title: input.title,
      message: input.message,
      type: input.type,
      relatedRequestId: input.relatedRequestId || null,
      isRead: false,
    });
  } catch (err) {
    console.error('Failed to create notification:', err);
  }
}

export async function notifyAllAdmins(
  title: string,
  message: string,
  type: NotificationType,
  relatedRequestId?: string | null
): Promise<void> {
  try {
    const db = mongoose.connection.db;
    if (!db) return;

    const admins = await db
      .collection('user')
      .find({ role: 'admin', isActive: { $ne: false } })
      .project({ _id: 1, id: 1 })
      .toArray();

    if (!admins.length) return;

    const docs = admins.map((admin) => ({
      userId: admin.id || admin._id.toString(),
      title,
      message,
      type,
      relatedRequestId: relatedRequestId || null,
      isRead: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    await Notification.insertMany(docs);
  } catch (err) {
    console.error('Failed to notify admins:', err);
  }
}
