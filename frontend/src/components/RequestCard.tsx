"use client";

import React from "react";
import { MapPin, Clock, MessageSquare, Flame, Truck, PackageCheck, Tag } from "lucide-react";
import { BuyRequest, formatCurrency, timeAgo } from "@/lib/types";

interface RequestCardProps {
  request: BuyRequest;
  myPitchPrice?: number | null;
  action?: React.ReactNode;
}

export function RequestCard({ request, myPitchPrice, action }: RequestCardProps) {
  const statusStyles: Record<BuyRequest["status"], string> = {
    open: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    matched: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    fulfilled: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    cancelled: "bg-slate-700/40 text-slate-400 border-white/10",
  };

  const urgencyStyles: Record<BuyRequest["urgency"], { label: string; cls: string }> = {
    asap: {
      label: "ASAP",
      cls: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    },
    today: {
      label: "Today",
      cls: "bg-orange-500/15 text-orange-300 border-orange-500/30",
    },
    "this-week": {
      label: "This Week",
      cls: "bg-white/5 text-slate-300 border-white/10",
    },
  };

  const urgency = urgencyStyles[request.urgency];

  return (
    <div className="group rounded-2xl bg-[#11151e] border border-white/[0.08] hover:border-white/20 transition-all p-5 flex flex-col justify-between gap-4 shadow-lg shadow-black/20">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                statusStyles[request.status]
              }`}
            >
              {request.status === "open" && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              )}
              {request.status}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${urgency.cls}`}
            >
              {request.urgency === "asap" && <Flame className="w-3 h-3" />}
              {urgency.label}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.04] text-slate-300 border border-white/10">
              <Tag className="w-3 h-3 text-slate-400" />
              {request.category}
            </span>
          </div>
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {timeAgo(request.createdAt)}
          </span>
        </div>

        <div>
          <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors leading-snug">
            {request.title}
          </h3>
          <p className="text-sm text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
            {request.description}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Buyer Budget</div>
            <div className="text-sm font-extrabold text-emerald-400 mt-0.5 font-mono">
              {formatCurrency(request.budgetMin)}–{formatCurrency(request.budgetMax)}
            </div>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Location</div>
            <div className="text-xs font-semibold text-slate-200 mt-1 flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{request.location}</span>
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Preferences</div>
            <div className="text-xs font-semibold text-slate-200 mt-1 flex items-center gap-1.5 capitalize">
              <Truck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {request.deliveryMode} · {request.condition}
            </div>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] text-slate-200 font-semibold">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
            {request.pitchCount} {request.pitchCount === 1 ? "pitch" : "pitches"}
          </span>
          {request.buyer?.name && (
            <span className="text-slate-400">
              by <span className="text-slate-200 font-medium">{request.buyer.name}</span>
            </span>
          )}
          {typeof myPitchPrice === "number" && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
              <PackageCheck className="w-3.5 h-3.5" />
              Your pitch: {formatCurrency(myPitchPrice)}
            </span>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>
    </div>
  );
}
