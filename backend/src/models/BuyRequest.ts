import mongoose, { Document, Schema } from "mongoose";

export const CATEGORIES = [
  "Electronics",
  "Fashion & Sneakers",
  "Home & Living",
  "Groceries & Essentials",
  "Auto & Parts",
  "Sports & Outdoors",
  "Services & Repairs",
  "Other",
] as const;

export type RequestCondition = "any" | "new" | "like-new" | "used";
export type RequestUrgency = "asap" | "today" | "this-week";
export type DeliveryMode = "delivery" | "pickup" | "either";
export type RequestStatus = "open" | "matched" | "fulfilled" | "cancelled";

export interface IBuyRequest extends Document {
  _id: mongoose.Types.ObjectId;
  buyerId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  category: string;
  budgetMin: number;
  budgetMax: number;
  condition: RequestCondition;
  urgency: RequestUrgency;
  location: string;
  deliveryMode: DeliveryMode;
  status: RequestStatus;
  acceptedPitchId?: mongoose.Types.ObjectId | null;
  pitchCount: number;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const buyRequestSchema = new Schema<IBuyRequest>(
  {
    buyerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 1200 },
    category: { type: String, required: true, trim: true, index: true },
    budgetMin: { type: Number, required: true, min: 1 },
    budgetMax: { type: Number, required: true, min: 1 },
    condition: {
      type: String,
      enum: ["any", "new", "like-new", "used"],
      default: "any",
    },
    urgency: {
      type: String,
      enum: ["asap", "today", "this-week"],
      default: "asap",
    },
    location: { type: String, required: true, trim: true },
    deliveryMode: {
      type: String,
      enum: ["delivery", "pickup", "either"],
      default: "delivery",
    },
    status: {
      type: String,
      enum: ["open", "matched", "fulfilled", "cancelled"],
      default: "open",
      index: true,
    },
    acceptedPitchId: { type: Schema.Types.ObjectId, ref: "Pitch", default: null },
    pitchCount: { type: Number, default: 0 },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true }
);

export const BuyRequest = mongoose.model<IBuyRequest>("BuyRequest", buyRequestSchema);
