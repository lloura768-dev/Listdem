"use client";

import React, { useState } from "react";
import { X, Radio, Zap } from "lucide-react";
import { api } from "@/lib/api";
import { BuyRequest, CATEGORIES } from "@/lib/types";
import { useSocket } from "@/context/SocketContext";

interface CreateRequestModalProps {
  open: boolean;
  defaultLocation?: string;
  onClose: () => void;
  onCreated: (request: BuyRequest) => void;
}

export function CreateRequestModal({
  open,
  defaultLocation = "Downtown Metro",
  onClose,
  onCreated,
}: CreateRequestModalProps) {
  const { onlineSellersCount } = useSocket();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [budgetMin, setBudgetMin] = useState("100");
  const [budgetMax, setBudgetMax] = useState("250");
  const [condition, setCondition] = useState("new");
  const [urgency, setUrgency] = useState("asap");
  const [deliveryMode, setDeliveryMode] = useState("delivery");
  const [location, setLocation] = useState(defaultLocation);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const { request } = await api.createRequest({
        title,
        description,
        category,
        budgetMin: Number(budgetMin),
        budgetMax: Number(budgetMax),
        condition,
        urgency,
        location,
        deliveryMode,
      });
      setTitle("");
      setDescription("");
      onCreated(request);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not broadcast your request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="animate-slide-up w-full max-w-xl rounded-3xl bg-[#11151e] border border-white/15 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-[#151a26]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Radio className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Broadcast a Buy Request</h2>
              <p className="text-xs text-slate-400">
                Instantly pings <span className="text-emerald-400 font-semibold">{onlineSellersCount} online sellers</span> to compete with offers
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              What do you want to buy?
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Apple AirPods Pro 2 (USB-C) or PlayStation 5 Slim"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-sm text-white placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-sm text-white"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Location</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Neighborhood or city"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Min Budget ($)
              </label>
              <input
                type="number"
                min={1}
                required
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-sm text-white font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Max Budget ($)
              </label>
              <input
                type="number"
                min={1}
                required
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-sm text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Urgency</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-xs text-white"
              >
                <option value="asap">ASAP (Now)</option>
                <option value="today">Today</option>
                <option value="this-week">This Week</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-xs text-white"
              >
                <option value="any">Any</option>
                <option value="new">Brand New</option>
                <option value="like-new">Like New</option>
                <option value="used">Used OK</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Fulfillment</label>
              <select
                value={deliveryMode}
                onChange={(e) => setDeliveryMode(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-xs text-white"
              >
                <option value="delivery">Delivery</option>
                <option value="pickup">Pickup</option>
                <option value="either">Either</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Specs, color, size, or delivery instructions
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Give sellers exact specs so they can pitch accurate prices and ETAs..."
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
              <Zap className="w-4 h-4" />
              {submitting
                ? "Broadcasting..."
                : `Broadcast Live (${onlineSellersCount} online)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
