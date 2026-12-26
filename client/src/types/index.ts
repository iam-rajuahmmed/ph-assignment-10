export type UserRole = 'admin' | 'operator' | 'customer';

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

export interface AppUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  image?: string;
  role: UserRole;
  isActive?: boolean;
  createdAt?: string;
}

export interface WasteCategory {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  pricePerKg: number;
  acceptedExamples: string[];
  recyclableGuide?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface ServiceArea {
  _id: string;
  name: string;
  city: string;
  description?: string;
  isActive: boolean;
}

export interface RecyclingCenter {
  _id: string;
  name: string;
  address: string;
  city: string;
  acceptedTypes: string[];
  phone?: string;
  isActive: boolean;
}

export interface CollectionItem {
  _id: string;
  categoryId: string;
  categoryName: string;
  categoryImage?: string;
  unitPrice: number;
  estimatedWeightKg: number;
  actualWeightKg: number | null;
  description?: string;
  wasteImage?: string;
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
  recyclingCenterId?: string | null;
  recyclingCenterName?: string | null;
  processingNotes?: string;
  processingStatus: ProcessingStatus;
  processedAt?: string | null;
}

export interface StatusHistoryEntry {
  status: RequestStatus;
  note: string;
  actorId: string;
  actorRole: string;
  timestamp: string;
}

export interface CollectionRequest {
  _id: string;
  requestNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  assignedOperatorId?: string | null;
  assignedOperatorName?: string | null;
  assignedOperatorPhone?: string | null;
  areaId: string;
  areaName: string;
  city: string;
  pickupAddress: string;
  preferredDate: string;
  preferredTimeSlot: string;
  scheduledDate?: string | null;
  scheduledTimeSlot?: string | null;
  instructions?: string;
  items: CollectionItem[];
  estimatedTotalFee: number;
  finalTotalFee: number | null;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  rejectionReason?: string;
  cancellationReason?: string;
  collectionProofImage?: string;
  collectionNotes?: string;
  collectedAt?: string | null;
  completedAt?: string | null;
  statusHistory: StatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  _id: string;
  requestId: string;
  requestNumber: string;
  customerId: string;
  customerEmail: string;
  transactionId: string;
  stripeSessionId: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';
  paidAt?: string | null;
  createdAt: string;
}

export interface AppNotification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  relatedRequestId?: string | null;
  isRead: boolean;
  createdAt: string;
}
