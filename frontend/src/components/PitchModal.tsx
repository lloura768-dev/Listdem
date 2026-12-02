"use client";

import React, { useEffect, useState } from "react";
import { X, Send, Clock, DollarSign } from "lucide-react";
import { api } from "@/lib/api";
import { BuyRequest, Pitch, formatCurrency } from "@/lib/types";

interface PitchModalProps {
  request: BuyRequest | null;
  existingPitch?: Pitch | null;
  onClose: () => void;
  onSubmitted: (pitch: Pitch, updatedRequest: BuyRequest) => void;
}

const ETA_PRESETS = [
  { label: "15m", value: 15 },
  { label: "30m", value: 30 },
  { label: "45m", value: 45 },
  { label: "1h", value: 60 },
  { label: "2h", value: 120 },
];

export function PitchModal({ request, existingPitch, onClose, onSubmitted }: PitchModalProps) {
  const [price, setPrice] = useState("");
  const [etaMinutes, setEtaMinutes] = useState(25);
  const [condition, setCondition] = useState("new");
  const [deliveryMode, setDeliveryMode] = useState("delivery");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!request) return;
    if (existingPitch) {
      setPrice(String(existingPitch.price));
      setEtaMinutes(existingPitch.etaMinutes);
      setCondition(existingPitch.condition);
      setDeliveryMode(existingPitch.deliveryMode);
      setMessage(existingPitch.message);
    } else {
      const midpoint = Math.round((request.budgetMin + request.budgetMax) / 2);
      setPrice(String(midpoint));
      setEtaMinutes(25);
      setCondition(request.condition === "any" ? "new" : request.condition);
      setDeliveryMode(request.deliveryMode === "pickup" ? "pickup" : "delivery");
      setMessage("");
    }
    setError(null);
  }, [request, existingPitch]);

  if (!request) return null;

  const numericPrice = Number(price) || 0;
  const budgetFeedback =
    numericPrice <= 0
      ? null
      : numericPrice <= request.budgetMax
      ? {
          text:
            numericPrice <= request.budgetMin
              ? "Aggressive offer — below buyer minimum!"
              : "Sweet spot — right inside buyer budget",
          cls: "text-emerald-400",
        }
      : {
          text: `${formatCurrency(numericPrice - request.budgetMax)} above buyer's max budget`,
          cls: "text-amber-400",
        };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.submitPitch(request.id, {
        price: Number(price),
        etaMinutes: Number(etaMinutes),
        condition,
        deliveryMode,
        message,
      });
      onSubmitted(res.pitch, res.request);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send pitch");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="animate-slide-up w-full max-w-lg rounded-3xl bg-[#11151e] border border-white/15 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-[#151a26]">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              {existingPitch ? "Update Your Live Pitch" : "Send Competing Pitch"}
            </div>
            <h2 className="text-base font-bold text-white line-clamp-1">{request.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-3.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-slate-400">Buyer Budget: </span>
              <span className="font-bold text-emerald-400 font-mono">
                {formatCurrency(request.budgetMin)} – {formatCurrency(request.budgetMax)}
              </span>
            </div>
            <div className="text-slate-400">
              {request.location} · <span className="capitalize text-slate-200">{request.deliveryMode}</span>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Your Offer Price ($)
            </label>
            <div className="relative">
              <DollarSign className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="number"
                min={1}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-base font-bold font-mono text-white"
              />
            </div>
            {budgetFeedback && (
              <p className={`text-xs mt-1.5 font-medium ${budgetFeedback.cls}`}>
                {budgetFeedback.text}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Estimated Arrival / Fulfillment Time (minutes)
            </label>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {ETA_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setEtaMinutes(preset.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    etaMinutes === preset.value
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/50"
                      : "bg-white/[0.03] text-slate-400 border-white/10 hover:text-white"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              <div className="relative flex-1 min-w-[90px]">
                <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min={5}
                  max={10080}
                  required
                  value={etaMinutes}
                  onChange={(e) => setEtaMinutes(Number(e.target.value))}
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-xs font-mono text-white"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Item Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-xs text-white"
              >
                <option value="new">Brand New / Sealed</option>
                <option value="like-new">Like New / Open Box</option>
                <option value="used">Used / Verified</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Fulfillment</label>
              <select
                value={deliveryMode}
                onChange={(e) => setDeliveryMode(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-xs text-white"
              >
                <option value="delivery">Courier Delivery</option>
                <option value="pickup">In-Store Pickup</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Why should the buyer pick your pitch?
            </label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g., Factory-sealed in stock right now. Includes receipt, warranty, and courier drop-off in 25 mins."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-sm text-white placeholder:text-slate-500 resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-sm transition-colors cursor-pointer flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Sending Pitch..." : existingPitch ? "Update Live Pitch" : "Send Live Pitch"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
