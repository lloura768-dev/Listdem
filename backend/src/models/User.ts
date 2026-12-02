import mongoose, { Document, Schema } from "mongoose";

export type UserRole = "buyer" | "seller";

export interface ISellerProfile {
  storeName: string;
  categories: string[];
  bio: string;
  rating: number;
  completedDeals: number;
  avgEtaMinutes: number;
}

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  isOnline: boolean;
  location: string;
  sellerProfile?: ISellerProfile;
  createdAt: Date;
  updatedAt: Date;
}

const sellerProfileSchema = new Schema<ISellerProfile>(
  {
    storeName: { type: String, default: "" },
    categories: { type: [String], default: [] },
    bio: { type: String, default: "" },
    rating: { type: Number, default: 4.9, min: 1, max: 5 },
    completedDeals: { type: Number, default: 0 },
    avgEtaMinutes: { type: Number, default: 25 },
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["buyer", "seller"], required: true },
    isOnline: { type: Boolean, default: false },
    location: { type: String, default: "Downtown Metro", trim: true },
    sellerProfile: { type: sellerProfileSchema, default: undefined },
  },
  { timestamps: true }
);

export function toPublicUser(user: IUser) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isOnline: user.isOnline,
    location: user.location,
    sellerProfile: user.sellerProfile,
    createdAt: user.createdAt,
  };
}

export const User = mongoose.model<IUser>("User", userSchema);
