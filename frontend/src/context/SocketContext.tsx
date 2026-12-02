"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "./AuthContext";
import { BuyRequest, Pitch, formatCurrency, formatEta } from "@/lib/types";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";

export interface ToastNotification {
  id: string;
  tone: "emerald" | "amber" | "sky" | "rose";
  title: string;
  message: string;
  href?: string;
}

interface SocketContextValue {
  socket: Socket | null;
  connected: boolean;
  onlineSellersCount: number;
  incomingDispatches: BuyRequest[];
  dismissDispatch: (requestId: string) => void;
  toasts: ToastNotification[];
  pushToast: (toast: Omit<ToastNotification, "id">) => void;
  dismissToast: (id: string) => void;
}

const SocketContext = createContext<SocketContextValue | null>(null);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { token, user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [onlineSellersCount, setOnlineSellersCount] = useState(0);
  const [incomingDispatches, setIncomingDispatches] = useState<BuyRequest[]>([]);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastNotification, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 6500);
    },
    []
  );

  const dismissDispatch = useCallback((requestId: string) => {
    setIncomingDispatches((prev) => prev.filter((r) => r.id !== requestId));
  }, []);

  useEffect(() => {
    const s = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      auth: token ? { token } : {},
    });

    setSocket(s);

    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));

    s.on("stats:onlineSellers", (payload: { count: number }) => {
      if (typeof payload?.count === "number") {
        setOnlineSellersCount(payload.count);
      }
    });

    // Live Uber-style dispatch ping for online sellers
    s.on("request:dispatched", (reqData: BuyRequest) => {
      if (userRef.current?.role === "seller" && userRef.current?.isOnline) {
        setIncomingDispatches((prev) => {
          const withoutDup = prev.filter((r) => r.id !== reqData.id);
          return [reqData, ...withoutDup].slice(0, 3);
        });
      }
    });

    // Remove dispatch card if request gets matched or cancelled
    s.on("request:updated", (reqData: BuyRequest) => {
      if (reqData.status !== "open") {
        setIncomingDispatches((prev) => prev.filter((r) => r.id !== reqData.id));
      }
    });

    // Buyer receives live alert when a seller pitches on their request
    s.on("pitch:alert", (payload: { requestId: string; pitch: Pitch; request: BuyRequest }) => {
      const store = payload.pitch.seller?.sellerProfile?.storeName || payload.pitch.seller?.name || "A seller";
      pushToast({
        tone: "emerald",
        title: `New pitch from ${store}`,
        message: `${formatCurrency(payload.pitch.price)} · ETA ${formatEta(payload.pitch.etaMinutes)} for "${payload.request.title}"`,
        href: `/buyer/requests/${payload.requestId}`,
      });
    });

    // Winning seller gets celebratory deal lock notification
    s.on("deal:won", (payload: { requestId: string; pitch: Pitch; request: BuyRequest }) => {
      pushToast({
        tone: "emerald",
        title: "Pitch Accepted — Deal Locked!",
        message: `Buyer picked your ${formatCurrency(payload.pitch.price)} offer for "${payload.request.title}".`,
        href: "/seller",
      });
    });

    // Declined seller gets polite update
    s.on("pitch:declined", (payload: { request: BuyRequest }) => {
      pushToast({
        tone: "amber",
        title: "Request Matched with Another Seller",
        message: `"${payload.request.title}" has been claimed. Stay online for the next dispatch!`,
      });
    });

    return () => {
      s.disconnect();
    };
  }, [token, pushToast]);

  // Clear pending dispatch popups if seller switches offline or logs out
  useEffect(() => {
    if (!user || user.role !== "seller" || !user.isOnline) {
      setIncomingDispatches([]);
    }
  }, [user]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        onlineSellersCount,
        incomingDispatches,
        dismissDispatch,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket(): SocketContextValue {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error("useSocket must be used inside SocketProvider");
  }
  return ctx;
}
