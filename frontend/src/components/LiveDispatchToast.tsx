"use client";

import React from "react";
import Link from "next/link";
import { Radio, X, ArrowRight, Bell, MapPin, DollarSign } from "lucide-react";
import { useSocket } from "@/context/SocketContext";
import { formatCurrency } from "@/lib/types";

export function LiveDispatchToast() {
  const { incomingDispatches, dismissDispatch, toasts, dismissToast } = useSocket();

  if (incomingDispatches.length === 0 && toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none">
      {/* Uber-style Incoming Dispatch Alerts for Online Sellers */}
      {incomingDispatches.map((req) => (
        <div
          key={req.id}
          className="pointer-events-auto animate-slide-up rounded-2xl border border-emerald-400/50 bg-[#0d141b]/95 backdrop-blur-xl shadow-2xl shadow-emerald-950/60 overflow-hidden"
        >
          <div className="px-4 py-2 bg-emerald-500/15 border-b border-emerald-500/20 flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              Incoming Live Request
            </div>
            <button
              onClick={() => dismissDispatch(req.id)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Dismiss dispatch alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3">
            <div>
              <div className="text-xs text-emerald-400 font-semibold mb-0.5">{req.category}</div>
              <h4 className="font-bold text-white text-sm leading-snug">{req.title}</h4>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span className="flex items-center gap-1 font-semibold text-emerald-300">
                <DollarSign className="w-3.5 h-3.5" />
                {formatCurrency(req.budgetMin)} – {formatCurrency(req.budgetMax)}
              </span>
              <span className="flex items-center gap-1 text-slate-400">
                <MapPin className="w-3.5 h-3.5" />
                {req.location}
              </span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Link
                href={`/seller?pitch=${req.id}`}
                onClick={() => dismissDispatch(req.id)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors"
              >
                Pitch Offer Now
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                onClick={() => dismissDispatch(req.id)}
                className="py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-medium cursor-pointer"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      ))}

      {/* General Real-Time Toasts */}
      {toasts.map((toast) => {
        const toneMap = {
          emerald: "border-emerald-500/40 bg-[#0d1715]/95 text-emerald-300",
          amber: "border-amber-500/40 bg-[#1a150c]/95 text-amber-300",
          sky: "border-sky-500/40 bg-[#0d151e]/95 text-sky-300",
          rose: "border-rose-500/40 bg-[#1e0f14]/95 text-rose-300",
        };
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-slide-up rounded-2xl border backdrop-blur-xl p-4 shadow-xl ${toneMap[toast.tone]}`}
          >
            <div className="flex items-start gap-3">
              <Bell className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white">{toast.title}</p>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{toast.message}</p>
                {toast.href && (
                  <Link
                    href={toast.href}
                    onClick={() => dismissToast(toast.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold mt-2 underline underline-offset-2 hover:text-white"
                  >
                    Open now <ArrowRight className="w-3 h-3" />
                  </Link>
                )}
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
