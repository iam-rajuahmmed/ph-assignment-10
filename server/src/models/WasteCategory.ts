import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IWasteCategory extends Document {
  name: string;
  slug: string;
  description: string;
  image: string;
  pricePerKg: number;
  acceptedExamples: string[];
  recyclableGuide: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const WasteCategorySchema = new Schema<IWasteCategory>(
  {
    name: { type: String, required: true, trim: true, unique: true },
    slug: { type: String, required: true, trim: true, unique: true },
    description: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    pricePerKg: { type: Number, required: true, min: 0 },
    acceptedExamples: { type: [String], default: [] },
    recyclableGuide: { type: String, default: '' },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const WasteCategory: Model<IWasteCategory> =
  (mongoose.models.WasteCategory as Model<IWasteCategory>) ||
  mongoose.model<IWasteCategory>('WasteCategory', WasteCategorySchema);
