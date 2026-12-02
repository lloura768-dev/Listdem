export type UserRole = "buyer" | "seller";

export interface SellerProfile {
  storeName: string;
  categories: string[];
  bio: string;
  rating: number;
  completedDeals: number;
  avgEtaMinutes: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isOnline: boolean;
  location: string;
  sellerProfile?: SellerProfile;
  createdAt?: string;
}

export type RequestCondition = "any" | "new" | "like-new" | "used";
export type RequestUrgency = "asap" | "today" | "this-week";
export type DeliveryMode = "delivery" | "pickup" | "either";
export type RequestStatus = "open" | "matched" | "fulfilled" | "cancelled";

export type PitchCondition = "new" | "like-new" | "used";
export type PitchDeliveryMode = "delivery" | "pickup";
export type PitchStatus = "pending" | "accepted" | "declined" | "withdrawn";

export interface BuyRequest {
  id: string;
  buyerId: string;
  buyer?: {
    id: string;
    name: string;
    location: string;
  };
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
  acceptedPitchId?: string | null;
  acceptedPitch?: Pitch;
  pitchCount: number;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Pitch {
  id: string;
  requestId: string;
  sellerId: string;
  seller?: {
    id: string;
    name: string;
    location: string;
    isOnline: boolean;
    sellerProfile?: SellerProfile;
  };
  request?: BuyRequest;
  price: number;
  etaMinutes: number;
  condition: PitchCondition;
  deliveryMode: PitchDeliveryMode;
  message: string;
  status: PitchStatus;
  createdAt: string;
  updatedAt: string;
}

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

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatEta(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs} hr` : `${hrs}h ${rem}m`;
}

export function timeAgo(dateString: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateString).getTime()) / 1000));
  if (diffSec < 45) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}
