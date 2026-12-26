import mongoose, { Schema, Document, Model } from 'mongoose';

export type NotificationType =
  | 'REQUEST_CREATED'
  | 'REQUEST_APPROVED'
  | 'REQUEST_REJECTED'
  | 'PICKUP_SCHEDULED'
  | 'WASTE_COLLECTED'
  | 'AWAITING_PAYMENT'
  | 'PAYMENT_COMPLETED'
  | 'RECYCLING_COMPLETED'
  | 'REQUEST_CANCELLED'
  | 'OPERATOR_ASSIGNED'
  | 'GENERAL';

export interface INotification extends Document {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedRequestId?: string | null;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: [
        'REQUEST_CREATED',
        'REQUEST_APPROVED',
        'REQUEST_REJECTED',
        'PICKUP_SCHEDULED',
        'WASTE_COLLECTED',
        'AWAITING_PAYMENT',
        'PAYMENT_COMPLETED',
        'RECYCLING_COMPLETED',
        'REQUEST_CANCELLED',
        'OPERATOR_ASSIGNED',
        'GENERAL',
      ],
      default: 'GENERAL',
    },
    relatedRequestId: { type: String, default: null },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const Notification: Model<INotification> =
  (mongoose.models.Notification as Model<INotification>) ||
  mongoose.model<INotification>('Notification', NotificationSchema);
