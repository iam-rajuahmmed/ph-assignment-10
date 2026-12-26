import mongoose, { Schema, Document, Model } from 'mongoose';

export type PaymentRecordStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';

export interface IPayment extends Document {
  requestId: mongoose.Types.ObjectId;
  requestNumber: string;
  customerId: string;
  customerEmail: string;
  transactionId: string;
  stripeSessionId: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: PaymentRecordStatus;
  gatewayResponse?: Record<string, unknown>;
  paidAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    requestId: {
      type: Schema.Types.ObjectId,
      ref: 'CollectionRequest',
      required: true,
      index: true,
    },
    requestNumber: { type: String, required: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerEmail: { type: String, required: true },
    transactionId: { type: String, required: true, unique: true },
    stripeSessionId: { type: String, required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'usd' },
    paymentMethod: { type: String, default: 'Stripe Card' },
    status: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    gatewayResponse: { type: Schema.Types.Mixed, default: {} },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Prevent more than one PAID record per collection request at the DB index level
PaymentSchema.index(
  { requestId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'PAID' } }
);

export const Payment: Model<IPayment> =
  (mongoose.models.Payment as Model<IPayment>) ||
  mongoose.model<IPayment>('Payment', PaymentSchema);
