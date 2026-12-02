"use client";

import React from "react";
import { Star, Clock, CheckCircle2, Truck, Sparkles, Award, XCircle } from "lucide-react";
import { Pitch, formatCurrency, formatEta, timeAgo } from "@/lib/types";

interface PitchCardProps {
  pitch: Pitch;
  budgetMax?: number;
  isLowestPrice?: boolean;
  isFastestEta?: boolean;
  canAccept?: boolean;
  canWithdraw?: boolean;
  busy?: boolean;
  onAccept?: (pitch: Pitch) => void;
  onWithdraw?: (pitch: Pitch) => void;
}

export function PitchCard({
  pitch,
  budgetMax,
  isLowestPrice,
  isFastestEta,
  canAccept,
  canWithdraw,
  busy,
  onAccept,
  onWithdraw,
}: PitchCardProps) {
  const storeName = pitch.seller?.sellerProfile?.storeName || pitch.seller?.name || "Verified Seller";
  const rating = pitch.seller?.sellerProfile?.rating ?? 4.9;
  const deals = pitch.seller?.sellerProfile?.completedDeals ?? 0;
  const isAccepted = pitch.status === "accepted";
  const isDeclined = pitch.status === "declined";
  const isUnderBudget = typeof budgetMax === "number" && pitch.price <= budgetMax;

  return (
    <div
      className={`animate-slide-up rounded-2xl border p-5 transition-all ${
        isAccepted
          ? "bg-emerald-950/35 border-emerald-400/60 shadow-lg shadow-emerald-950/40"
          : isDeclined
          ? "bg-[#11151e]/60 border-white/[0.06] opacity-65"
          : "bg-[#11151e] border-white/[0.1] hover:border-emerald-400/40"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-white text-base">{storeName}</span>
            {pitch.seller?.isOnline && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Live
              </span>
            )}
            {isAccepted && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500 text-slate-950">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Winning Pitch
              </span>
            )}
            {isDeclined && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400">
                <XCircle className="w-3 h-3" />
                Not Selected
              </span>
            )}
            {!isAccepted && !isDeclined && isLowestPrice && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <Award className="w-3 h-3" />
                Lowest Price
              </span>
            )}
            {!isAccepted && !isDeclined && isFastestEta && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                <Sparkles className="w-3 h-3" />
                Fastest ETA
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {rating.toFixed(2)}
            </span>
            <span>{deals} completed deals</span>
            {pitch.seller?.location && <span>· {pitch.seller.location}</span>}
            <span>· {timeAgo(pitch.createdAt)}</span>
          </div>
        </div>

        <div className="text-right">
          <div className="text-2xl font-extrabold font-mono text-white tracking-tight">
            {formatCurrency(pitch.price)}
          </div>
          {typeof budgetMax === "number" && (
            <div
              className={`text-[11px] font-semibold ${
                isUnderBudget ? "text-emerald-400" : "text-amber-400"
              }`}
            >
              {isUnderBudget
                ? `${formatCurrency(budgetMax - pitch.price)} under max budget`
                : `${formatCurrency(pitch.price - budgetMax)} above max`}
            </div>
          )}
        </div>
      </div>

      <p className="mt-3.5 text-sm text-slate-200 leading-relaxed bg-white/[0.03] border border-white/[0.06] rounded-xl p-3.5">
        “{pitch.message}”
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.05] text-slate-200 font-semibold">
            <Clock className="w-3.5 h-3.5 text-sky-400" />
            ETA {formatEta(pitch.etaMinutes)}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.05] text-slate-300 capitalize">
            <Truck className="w-3.5 h-3.5 text-slate-400" />
            {pitch.deliveryMode}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] text-slate-300 capitalize">
            Condition: {pitch.condition}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {canAccept && pitch.status === "pending" && onAccept && (
            <button
              onClick={() => onAccept(pitch)}
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-sm transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {busy ? "Locking Deal..." : "Accept Pitch & Lock Deal"}
            </button>
          )}
          {canWithdraw && pitch.status === "pending" && onWithdraw && (
            <button
              onClick={() => onWithdraw(pitch)}
              disabled={busy}
              className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-white/10 text-xs font-semibold transition-colors cursor-pointer"
            >
              Withdraw Pitch
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
