import { BuyRequest, Pitch, User, UserRole } from "./types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
export const TOKEN_STORAGE_KEY = "listdem_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  health: () =>
    apiFetch<{
      status: string;
      databaseMode: "external" | "memory";
      stats: { onlineSellers: number; openRequests: number; totalPitches: number };
    }>("/api/health"),

  // Auth
  demoAccounts: () => apiFetch<{ accounts: User[] }>("/api/auth/demo-accounts"),
  me: () => apiFetch<{ user: User }>("/api/auth/me"),
  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    location?: string;
    storeName?: string;
    categories?: string[];
    bio?: string;
  }) =>
    apiFetch<{ token: string; user: User }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateSellerStatus: (payload: {
    isOnline?: boolean;
    location?: string;
    storeName?: string;
    categories?: string[];
    bio?: string;
  }) =>
    apiFetch<{ user: User }>("/api/auth/seller/status", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  // Buy Requests
  listRequests: (params?: { status?: string; category?: string; urgency?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.category) query.set("category", params.category);
    if (params?.urgency) query.set("urgency", params.urgency);
    if (params?.search) query.set("search", params.search);
    const qs = query.toString();
    return apiFetch<{ requests: BuyRequest[]; onlineSellersCount: number }>(
      `/api/requests${qs ? `?${qs}` : ""}`
    );
  },
  myRequests: () => apiFetch<{ requests: BuyRequest[] }>("/api/requests/mine"),
  getRequest: (id: string) =>
    apiFetch<{ request: BuyRequest; pitches: Pitch[]; onlineSellersCount: number }>(
      `/api/requests/${id}`
    ),
  createRequest: (payload: {
    title: string;
    description: string;
    category: string;
    budgetMin: number;
    budgetMax: number;
    condition: string;
    urgency: string;
    location: string;
    deliveryMode: string;
  }) =>
    apiFetch<{ request: BuyRequest }>("/api/requests", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateRequestStatus: (id: string, status: "fulfilled" | "cancelled") =>
    apiFetch<{ request: BuyRequest }>(`/api/requests/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  // Pitches
  myPitches: () => apiFetch<{ pitches: Pitch[] }>("/api/pitches/mine"),
  submitPitch: (
    requestId: string,
    payload: {
      price: number;
      etaMinutes: number;
      condition: string;
      deliveryMode: string;
      message: string;
    }
  ) =>
    apiFetch<{ pitch: Pitch; request: BuyRequest; updated: boolean }>(
      `/api/pitches/request/${requestId}`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),
  acceptPitch: (pitchId: string) =>
    apiFetch<{ pitch: Pitch; request: BuyRequest }>(`/api/pitches/${pitchId}/accept`, {
      method: "POST",
    }),
  withdrawPitch: (pitchId: string) =>
    apiFetch<{ pitch: Pitch; request: BuyRequest | null }>(`/api/pitches/${pitchId}/withdraw`, {
      method: "PATCH",
    }),
};
