"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Radio,
  MapPin,
  Truck,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowUpDown,
  PackageCheck,
} from "lucide-react";
import { api } from "@/lib/api";
import { BuyRequest, Pitch, formatCurrency, formatEta, timeAgo } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { useSocket } from "@/context/SocketContext";
import { PitchCard } from "@/components/PitchCard";

type SortMode = "price" | "eta" | "newest";

export default function BuyerRequestWarRoomPage() {
  const params = useParams<{ id: string }>();
  const requestId = params?.id;
  const { user } = useAuth();
  const { socket, onlineSellersCount, pushToast } = useSocket();

  const [request, setRequest] = useState<BuyRequest | null>(null);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortMode>("price");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);

  useEffect(() => {
    if (!requestId) return;
    let active = true;
    api
      .getRequest(requestId)
      .then((res) => {
        if (!active) return;
        setRequest(res.request);
        setPitches(res.pitches);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load request");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [requestId]);

  // Subscribe to this request's live Socket.IO room
  useEffect(() => {
    if (!socket || !requestId) return;
    socket.emit("request:join", requestId);

    const handleNewPitch = (payload: { requestId: string; pitch: Pitch; request: BuyRequest }) => {
      if (payload.requestId !== requestId) return;
      setRequest(payload.request);
      setPitches((prev) => [payload.pitch, ...prev.filter((p) => p.id !== payload.pitch.id)]);
    };

    const handleWithdrawn = (payload: {
      requestId: string;
      pitchId: string;
      request: BuyRequest;
    }) => {
      if (payload.requestId !== requestId) return;
      setRequest(payload.request);
      setPitches((prev) => prev.filter((p) => p.id !== payload.pitchId));
    };

    const handleAccepted = (payload: { requestId: string; pitch: Pitch; request: BuyRequest }) => {
      if (payload.requestId !== requestId) return;
      setRequest(payload.request);
      setPitches((prev) =>
        prev.map((p) =>
          p.id === payload.pitch.id
            ? payload.pitch
            : p.status === "pending"
            ? { ...p, status: "declined" }
            : p
        )
      );
    };

    const handleUpdated = (updated: BuyRequest) => {
      if (updated.id !== requestId) return;
      setRequest(updated);
    };

    socket.on("pitch:new", handleNewPitch);
    socket.on("pitch:withdrawn", handleWithdrawn);
    socket.on("pitch:accepted", handleAccepted);
    socket.on("request:updated", handleUpdated);

    return () => {
      socket.emit("request:leave", requestId);
      socket.off("pitch:new", handleNewPitch);
      socket.off("pitch:withdrawn", handleWithdrawn);
      socket.off("pitch:accepted", handleAccepted);
      socket.off("request:updated", handleUpdated);
    };
  }, [socket, requestId]);

  const isOwner = Boolean(user && request && user.id === request.buyerId);

  const activePitches = useMemo(() => pitches.filter((p) => p.status !== "withdrawn"), [pitches]);
  const lowestPrice = useMemo(() => {
    const pending = activePitches.filter((p) => p.status === "pending");
    return pending.length > 0 ? Math.min(...pending.map((p) => p.price)) : null;
  }, [activePitches]);

  const fastestEta = useMemo(() => {
    const pending = activePitches.filter((p) => p.status === "pending");
    return pending.length > 0 ? Math.min(...pending.map((p) => p.etaMinutes)) : null;
  }, [activePitches]);

  const sortedPitches = useMemo(() => {
    const copy = [...activePitches];
    copy.sort((a, b) => {
      if (a.status === "accepted" && b.status !== "accepted") return -1;
      if (b.status === "accepted" && a.status !== "accepted") return 1;
      if (sortBy === "price") return a.price - b.price;
      if (sortBy === "eta") return a.etaMinutes - b.etaMinutes;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return copy;
  }, [activePitches, sortBy]);

  const handleAcceptPitch = async (pitch: Pitch) => {
    setBusyId(pitch.id);
    try {
      const res = await api.acceptPitch(pitch.id);
      setRequest(res.request);
      setPitches((prev) =>
        prev.map((p) =>
          p.id === res.pitch.id
            ? res.pitch
            : p.status === "pending"
            ? { ...p, status: "declined" }
            : p
        )
      );
      pushToast({
        tone: "emerald",
        title: "Deal Locked!",
        message: `You accepted ${
          pitch.seller?.sellerProfile?.storeName || pitch.seller?.name
        }'s offer at ${formatCurrency(pitch.price)}.`,
      });
    } catch (err) {
      pushToast({
        tone: "rose",
        title: "Could not accept pitch",
        message: err instanceof Error ? err.message : "Something went wrong",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (status: "fulfilled" | "cancelled") => {
    if (!request) return;
    setStatusBusy(true);
    try {
      const res = await api.updateRequestStatus(request.id, status);
      setRequest(res.request);
      pushToast({
        tone: status === "fulfilled" ? "emerald" : "amber",
        title: status === "fulfilled" ? "Order Marked Fulfilled!" : "Request Cancelled",
        message:
          status === "fulfilled"
            ? "Thanks for confirming delivery — the seller's completed deal counter has been updated."
            : "Your buy request has been closed.",
      });
    } catch (err) {
      pushToast({
        tone: "rose",
        title: "Status update failed",
        message: err instanceof Error ? err.message : "Could not update status",
      });
    } finally {
      setStatusBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-4">
        <div className="h-44 rounded-3xl bg-[#11151e] animate-pulse" />
        <div className="h-64 rounded-3xl bg-[#11151e] animate-pulse" />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-rose-300 font-semibold">{error || "Buy request not found"}</p>
        <Link
          href="/buyer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Buyer Hub
        </Link>
      </div>
    );
  }

  const winningPitch =
    pitches.find((p) => p.status === "accepted") || request.acceptedPitch || null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href={user?.role === "seller" ? "/seller" : "/buyer"}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {user?.role === "seller" ? "Seller Dispatch" : "Buyer Hub"}
        </Link>
        <span className="text-xs text-slate-500">Posted {timeAgo(request.createdAt)}</span>
      </div>

      {/* Live Radar / Deal Status Hero */}
      {request.status === "open" ? (
        <div className="rounded-3xl bg-gradient-to-r from-emerald-950/50 via-[#101820] to-[#11151e] border border-emerald-500/35 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
              <span className="absolute inset-0 rounded-full border border-emerald-400/50 animate-radar" />
              <span className="absolute inset-0 rounded-full border border-emerald-400/30 animate-radar-delayed" />
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center">
                <Radio className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Live Dispatch Active
              </div>
              <h2 className="text-lg font-extrabold text-white">
                Broadcasting to {onlineSellersCount} online sellers
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Competing offers arrive here automatically via Socket.IO — no refresh needed.
              </p>
            </div>
          </div>

          {isOwner && (
            <button
              onClick={() => handleStatusChange("cancelled")}
              disabled={statusBusy}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-white/10 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <XCircle className="w-4 h-4" />
              Cancel Request
            </button>
          )}
        </div>
      ) : request.status === "matched" ? (
        <div className="rounded-3xl bg-emerald-950/45 border border-emerald-400/60 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Matched & Dispatching
              </div>
              <h2 className="text-lg font-extrabold text-white">
                Locked with{" "}
                {winningPitch?.seller?.sellerProfile?.storeName ||
                  winningPitch?.seller?.name ||
                  "Seller"}{" "}
                {winningPitch
                  ? `for ${formatCurrency(winningPitch.price)} · ETA ${formatEta(
                      winningPitch.etaMinutes
                    )}`
                  : ""}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                All competing pitches have been automatically closed.
              </p>
            </div>
          </div>

          {isOwner && (
            <button
              onClick={() => handleStatusChange("fulfilled")}
              disabled={statusBusy}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer flex items-center gap-2 shrink-0"
            >
              <PackageCheck className="w-4 h-4" />
              {statusBusy ? "Confirming..." : "Mark Fulfilled / Received"}
            </button>
          )}
        </div>
      ) : request.status === "fulfilled" ? (
        <div className="rounded-3xl bg-indigo-950/40 border border-indigo-400/50 p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center shrink-0">
            <Sparkles className="w-6 h-6 text-indigo-300" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              Deal Completed
            </div>
            <h2 className="text-lg font-extrabold text-white">
              Order fulfilled successfully!
            </h2>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-slate-900 border border-white/10 p-5 text-sm text-slate-400">
          This buy request was cancelled.
        </div>
      )}

      {/* Request Summary Card */}
      <div className="rounded-3xl bg-[#11151e] border border-white/10 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-white/5 text-slate-300 border border-white/10 font-semibold">
                {request.category}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold uppercase">
                {request.urgency}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-white">{request.title}</h1>
          </div>

          <div className="rounded-2xl bg-white/[0.03] border border-white/10 px-4 py-2.5 text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Target Budget</div>
            <div className="text-xl font-extrabold font-mono text-emerald-400">
              {formatCurrency(request.budgetMin)} – {formatCurrency(request.budgetMax)}
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">{request.description}</p>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-white/[0.07] text-xs text-slate-400">
          <span className="flex items-center gap-1.5 text-slate-200">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            {request.location}
          </span>
          <span className="flex items-center gap-1.5 capitalize text-slate-200">
            <Truck className="w-3.5 h-3.5 text-sky-400" />
            {request.deliveryMode}
          </span>
          <span className="capitalize">Condition: {request.condition}</span>
          {request.buyer?.name && <span>Buyer: {request.buyer.name}</span>}
        </div>
      </div>

      {/* Live Competing Pitches */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-white">
            Competing Seller Pitches ({sortedPitches.length})
          </h2>

          <div className="flex items-center gap-1.5 bg-[#11151e] border border-white/10 rounded-xl p-1 text-xs">
            <span className="px-2 text-slate-400 flex items-center gap-1">
              <ArrowUpDown className="w-3.5 h-3.5" />
              Sort:
            </span>
            {(
              [
                { id: "price", label: "Lowest Price" },
                { id: "eta", label: "Fastest ETA" },
                { id: "newest", label: "Newest" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setSortBy(opt.id)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  sortBy === opt.id
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {sortedPitches.length === 0 ? (
          <div className="rounded-3xl bg-[#11151e] border border-dashed border-white/15 p-12 text-center space-y-2">
            <p className="text-base font-bold text-white">Waiting for first seller pitch...</p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Online sellers have received this dispatch. Open a second browser tab signed in as a
              Seller (e.g., Maya&apos;s Tech Hub) to pitch on this request and watch it land here live!
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {sortedPitches.map((pitch) => (
              <PitchCard
                key={pitch.id}
                pitch={pitch}
                budgetMax={request.budgetMax}
                isLowestPrice={lowestPrice !== null && pitch.price === lowestPrice}
                isFastestEta={fastestEta !== null && pitch.etaMinutes === fastestEta}
                canAccept={isOwner && request.status === "open"}
                busy={busyId === pitch.id}
                onAccept={handleAcceptPitch}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
