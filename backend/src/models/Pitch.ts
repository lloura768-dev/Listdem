import mongoose, { Document, Schema } from "mongoose";

export type PitchCondition = "new" | "like-new" | "used";
export type PitchDeliveryMode = "delivery" | "pickup";
export type PitchStatus = "pending" | "accepted" | "declined" | "withdrawn";

export interface IPitch extends Document {
  _id: mongoose.Types.ObjectId;
  requestId: mongoose.Types.ObjectId;
  sellerId: mongoose.Types.ObjectId;
  price: number;
  etaMinutes: number;
  condition: PitchCondition;
  deliveryMode: PitchDeliveryMode;
  message: string;
  status: PitchStatus;
  createdAt: Date;
  updatedAt: Date;
}

const pitchSchema = new Schema<IPitch>(
  {
    requestId: { type: Schema.Types.ObjectId, ref: "BuyRequest", required: true, index: true },
    sellerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    price: { type: Number, required: true, min: 1 },
    etaMinutes: { type: Number, required: true, min: 5, max: 10080 },
    condition: {
      type: String,
      enum: ["new", "like-new", "used"],
      default: "new",
    },
    deliveryMode: {
      type: String,
      enum: ["delivery", "pickup"],
      default: "delivery",
    },
    message: { type: String, required: true, trim: true, maxlength: 600 },
    status: {
      type: String,
      enum: ["pending", "accepted", "declined", "withdrawn"],
      default: "pending",
      index: true,
    },
  },
  { timestamps: true }
);

pitchSchema.index({ requestId: 1, sellerId: 1 });

export const Pitch = mongoose.model<IPitch>("Pitch", pitchSchema);
