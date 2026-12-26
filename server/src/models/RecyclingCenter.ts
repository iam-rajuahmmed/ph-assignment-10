import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IRecyclingCenter extends Document {
  name: string;
  address: string;
  city: string;
  acceptedTypes: string[];
  phone: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const RecyclingCenterSchema = new Schema<IRecyclingCenter>(
  {
    name: { type: String, required: true, trim: true, unique: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    acceptedTypes: { type: [String], default: [] },
    phone: { type: String, default: '' },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const RecyclingCenter: Model<IRecyclingCenter> =
  (mongoose.models.RecyclingCenter as Model<IRecyclingCenter>) ||
  mongoose.model<IRecyclingCenter>('RecyclingCenter', RecyclingCenterSchema);
