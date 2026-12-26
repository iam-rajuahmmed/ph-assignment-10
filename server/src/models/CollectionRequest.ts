import mongoose, { Schema, Document, Model } from 'mongoose';

export type RequestStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'SCHEDULED'
  | 'COLLECTED'
  | 'AWAITING_PAYMENT'
  | 'PAID'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED';

export type ProcessingStatus = 'PENDING' | 'PROCESSED';

export interface ICollectionItem {
  _id?: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  categoryName: string;
  categoryImage?: string;
  unitPrice: number;
  estimatedWeightKg: number;
  actualWeightKg: number | null;
  description?: string;
  wasteImage?: string;
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
  recyclingCenterId?: mongoose.Types.ObjectId | null;
  recyclingCenterName?: string | null;
  processingNotes?: string;
  processingStatus: ProcessingStatus;
  processedAt?: Date | null;
}

export interface IStatusHistoryEntry {
  status: RequestStatus;
  note: string;
  actorId: string;
  actorRole: string;
  timestamp: Date;
}

export interface ICollectionRequest extends Document {
  requestNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  assignedOperatorId?: string | null;
  assignedOperatorName?: string | null;
  assignedOperatorPhone?: string | null;
  areaId: mongoose.Types.ObjectId;
  areaName: string;
  city: string;
  pickupAddress: string;
  preferredDate: Date;
  preferredTimeSlot: string;
  scheduledDate?: Date | null;
  scheduledTimeSlot?: string | null;
  instructions?: string;
  items: ICollectionItem[];
  estimatedTotalFee: number;
  finalTotalFee: number | null;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  rejectionReason?: string;
  cancellationReason?: string;
  collectionProofImage?: string;
  collectionNotes?: string;
  collectedAt?: Date | null;
  completedAt?: Date | null;
  statusHistory: IStatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const CollectionItemSchema = new Schema<ICollectionItem>(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: 'WasteCategory', required: true },
    categoryName: { type: String, required: true },
    categoryImage: { type: String, default: '' },
    unitPrice: { type: Number, required: true, min: 0 },
    estimatedWeightKg: { type: Number, required: true, min: 0.1 },
    actualWeightKg: { type: Number, default: null, min: 0 },
    description: { type: String, default: '' },
    wasteImage: { type: String, default: '' },
    recyclableWeightKg: { type: Number, default: 0, min: 0 },
    nonRecyclableWeightKg: { type: Number, default: 0, min: 0 },
    recyclingCenterId: { type: Schema.Types.ObjectId, ref: 'RecyclingCenter', default: null },
    recyclingCenterName: { type: String, default: null },
    processingNotes: { type: String, default: '' },
    processingStatus: {
      type: String,
      enum: ['PENDING', 'PROCESSED'],
      default: 'PENDING',
    },
    processedAt: { type: Date, default: null },
  },
  { _id: true }
);

const StatusHistorySchema = new Schema<IStatusHistoryEntry>(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    actorId: { type: String, required: true },
    actorRole: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const CollectionRequestSchema = new Schema<ICollectionRequest>(
  {
    requestNumber: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    customerPhone: { type: String, default: '' },
    assignedOperatorId: { type: String, default: null, index: true },
    assignedOperatorName: { type: String, default: null },
    assignedOperatorPhone: { type: String, default: null },
    areaId: { type: Schema.Types.ObjectId, ref: 'ServiceArea', required: true },
    areaName: { type: String, required: true },
    city: { type: String, required: true },
    pickupAddress: { type: String, required: true },
    preferredDate: { type: Date, required: true },
    preferredTimeSlot: { type: String, required: true },
    scheduledDate: { type: Date, default: null },
    scheduledTimeSlot: { type: String, default: null },
    instructions: { type: String, default: '' },
    items: { type: [CollectionItemSchema], required: true },
    estimatedTotalFee: { type: Number, required: true, min: 0 },
    finalTotalFee: { type: Number, default: null, min: 0 },
    status: {
      type: String,
      enum: [
        'REQUESTED',
        'APPROVED',
        'REJECTED',
        'SCHEDULED',
        'COLLECTED',
        'AWAITING_PAYMENT',
        'PAID',
        'COMPLETED',
        'CANCELLED',
      ],
      default: 'REQUESTED',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['UNPAID', 'PENDING', 'PAID', 'FAILED'],
      default: 'UNPAID',
      index: true,
    },
    rejectionReason: { type: String, default: '' },
    cancellationReason: { type: String, default: '' },
    collectionProofImage: { type: String, default: '' },
    collectionNotes: { type: String, default: '' },
    collectedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    statusHistory: { type: [StatusHistorySchema], default: [] },
  },
  { timestamps: true }
);

export const CollectionRequest: Model<ICollectionRequest> =
  (mongoose.models.CollectionRequest as Model<ICollectionRequest>) ||
  mongoose.model<ICollectionRequest>('CollectionRequest', CollectionRequestSchema);
