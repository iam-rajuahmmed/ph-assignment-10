import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IServiceArea extends Document {
  name: string;
  city: string;
  description: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceAreaSchema = new Schema<IServiceArea>(
  {
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

ServiceAreaSchema.index({ name: 1, city: 1 }, { unique: true });

export const ServiceArea: Model<IServiceArea> =
  (mongoose.models.ServiceArea as Model<IServiceArea>) ||
  mongoose.model<IServiceArea>('ServiceArea', ServiceAreaSchema);
