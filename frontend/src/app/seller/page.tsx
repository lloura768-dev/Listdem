"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Power,
  Radio,
  Store,
  Send,
  Trophy,
  Clock,
  Search,
  Star,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { api } from "@/lib/api";
import { BuyRequest, CATEGORIES, Pitch, formatCurrency, formatEta } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { useSocket } from "@/context/SocketContext";
import { RequestCard } from "@/components/RequestCard";
import { PitchModal } from "@/components/PitchModal";

type SellerTab = "radar" | "active" | "deals";

function SellerDispatchConsoleInner() {
  const searchParams = useSearchParams();
  const pitchQueryId = searchParams.get("pitch");

  const { user, loading: authLoading, demoLogin, toggleSellerOnline } = useAuth();
  const { socket, pushToast } = useSocket();

  const [tab, setTab] = useState<SellerTab>("radar");
  const [openRequests, setOpenRequests] = useState<BuyRequest[]>([]);
  const [myPitches, setMyPitches] = useState<Pitch[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedRequest, setSelectedRequest] = useState<BuyRequest | null>(null);

  const loadData = useCallback(async () => {
    if (!user || user.role !== "seller") return;
    try {
      const [reqRes, pitchRes] = await Promise.all([
        api.listRequests({ status: "open" }),
        api.myPitches(),
      ]);
      setOpenRequests(reqRes.requests);
      setMyPitches(pitchRes.pitches);
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "seller") {
      setLoading(false);
      return;
    }
    loadData();
  }, [authLoading, user, loadData]);

  // Open pitch modal directly when coming from a LiveDispatchToast ?pitch=<id> link
  useEffect(() => {
    if (!pitchQueryId || openRequests.length === 0) return;
    const match = openRequests.find((r) => r.id === pitchQueryId);
    if (match) {
      setSelectedRequest(match);
    }
  }, [pitchQueryId, openRequests]);

  // Real-time Socket.IO listeners for incoming buy requests and deal updates
  useEffect(() => {
    if (!socket || !user || user.role !== "seller") return;

    const handleNewRequest = (req: BuyRequest) => {
      setOpenRequests((prev) => [req, ...prev.filter((r) => r.id !== req.id)]);
    };

    const handleUpdatedRequest = (req: BuyRequest) => {
      setOpenRequests((prev) => {
        if (req.status !== "open") {
          return prev.filter((r) => r.id !== req.id);
        }
        const exists = prev.some((r) => r.id === req.id);
        return exists ? prev.map((r) => (r.id === req.id ? req : r)) : [req, ...prev];
      });
    };

    const handleDealUpdate = () => {
      api
        .myPitches()
        .then((res) => setMyPitches(res.pitches))
        .catch(() => {});
    };

    socket.on("request:created", handleNewRequest);
    socket.on("request:updated", handleUpdatedRequest);
    socket.on("deal:won", handleDealUpdate);
    socket.on("pitch:declined", handleDealUpdate);

    return () => {
      socket.off("request:created", handleNewRequest);
      socket.off("request:updated", handleUpdatedRequest);
      socket.off("deal:won", handleDealUpdate);
      socket.off("pitch:declined", handleDealUpdate);
    };
  }, [socket, user]);

  const myPendingPitchByRequest = useMemo(() => {
    const map = new Map<string, Pitch>();
    for (const p of myPitches) {
      if (p.status === "pending") {
        map.set(p.requestId, p);
      }
    }
    return map;
  }, [myPitches]);

  const filteredRequests = useMemo(() => {
    return openRequests.filter((r) => {
      if (categoryFilter !== "all" && r.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${r.title} ${r.description} ${r.location} ${r.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [openRequests, categoryFilter, search]);

  const pendingPitches = useMemo(
    () => myPitches.filter((p) => p.status === "pending"),
    [myPitches]
  );
  const completedOrDeclinedPitches = useMemo(
    () => myPitches.filter((p) => p.status === "accepted" || p.status === "declined"),
    [myPitches]
  );
  const wonCount = useMemo(
    () => myPitches.filter((p) => p.status === "accepted").length,
    [myPitches]
  );

  const handleToggleOnline = async () => {
    if (toggling) return;
    setToggling(true);
    try {
      const updated = await toggleSellerOnline();
      if (updated) {
        pushToast({
          tone: updated.isOnline ? "emerald" : "amber",
          title: updated.isOnline ? "Radar Active — You Are ONLINE" : "You Are Now OFFLINE",
          message: updated.isOnline
            ? "New buyer requests will alert you live in real time."
            : "You won't receive live dispatch popups while offline.",
        });
      }
    } catch (err) {
      pushToast({
        tone: "rose",
        title: "Could not change status",
        message: err instanceof Error ? err.message : "Failed to update status",
      });
    } finally {
      setToggling(false);
    }
  };

  const handleWithdraw = async (pitch: Pitch) => {
    try {
      await api.withdrawPitch(pitch.id);
      setMyPitches((prev) =>
        prev.map((p) => (p.id === pitch.id ? { ...p, status: "withdrawn" } : p))
      );
      pushToast({
        tone: "amber",
        title: "Pitch withdrawn",
        message: "You can submit a new offer on that request anytime while it's open.",
      });
    } catch (err) {
      pushToast({
        tone: "rose",
        title: "Withdraw failed",
        message: err instanceof Error ? err.message : "Could not withdraw pitch",
      });
    }
  };

  if (!authLoading && (!user || user.role !== "seller")) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="rounded-3xl bg-[#11151e] border border-white/10 p-8 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center">
            <Store className="w-7 h-7 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white">Seller Dispatch Console</h1>
            <p className="text-sm text-slate-400 mt-2">
              {user?.role === "buyer"
                ? "You are signed in as a Buyer. Switch to a Seller account to go online and pitch on live buy requests."
                : "Sign in as a Seller to toggle online, receive Uber-style dispatch pings, and win instant deals."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              onClick={async () => {
                await demoLogin("seller@listdem.app");
                pushToast({
                  tone: "emerald",
                  title: "Switched to Maya's Tech Hub",
                  message: "Your Seller Dispatch Radar is live!",
                });
              }}
              className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
            >
              Switch to Demo Seller (Maya)
            </button>
            <Link
              href="/auth"
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm"
            >
              Sign In / Create Seller Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isOnline = Boolean(user?.isOnline);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      {/* Uber-Driver-Style Online / Offline Dispatch Hero */}
      <div
        className={`rounded-3xl border p-6 sm:p-7 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6 ${
          isOnline
            ? "bg-gradient-to-r from-emerald-950/60 via-[#0e1918] to-[#11151e] border-emerald-500/40 shadow-xl shadow-emerald-950/40"
            : "bg-[#11151e] border-white/10"
        }`}
      >
        <div className="flex items-center gap-5">
          <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
            {isOnline && (
              <>
                <span className="absolute inset-0 rounded-full border border-emerald-400/50 animate-radar" />
                <span className="absolute inset-0 rounded-full border border-emerald-400/30 animate-radar-delayed" />
              </>
            )}
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
                isOnline
                  ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                  : "bg-slate-800 border-white/10 text-slate-400"
              }`}
            >
              <Radio className="w-6 h-6" />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                  isOnline
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {isOnline ? "ONLINE · RADAR ACTIVE" : "OFFLINE"}
              </span>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {(user?.sellerProfile?.rating ?? 5.0).toFixed(2)} ·{" "}
                {user?.sellerProfile?.completedDeals ?? 0} deals
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              {user?.sellerProfile?.storeName || user?.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              {isOnline
                ? "Listening for live buyer broadcasts — incoming requests ping immediately."
                : "Go online to receive instant floating dispatch alerts when buyers post."}
            </p>
          </div>
        </div>

        <button
          onClick={handleToggleOnline}
          disabled={toggling}
          className={`px-6 py-4 rounded-2xl font-extrabold text-sm transition-all cursor-pointer flex items-center justify-center gap-2.5 shrink-0 ${
            isOnline
              ? "bg-slate-900 hover:bg-slate-800 text-white border border-white/15"
              : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-950/60"
          }`}
        >
          <Power className="w-5 h-5" />
          {toggling
            ? "Updating..."
            : isOnline
            ? "Go Offline"
            : "Go Online & Start Receiving Pings"}
        </button>
      </div>

      {/* Tabs + Quick Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex p-1 rounded-2xl bg-[#11151e] border border-white/10">
          <button
            onClick={() => setTab("radar")}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer flex items-center gap-2 ${
              tab === "radar" ? "bg-emerald-500 text-slate-950" : "text-slate-400 hover:text-white"
            }`}
          >
            <Radio className="w-4 h-4" />
            Live Radar ({openRequests.length})
          </button>
          <button
            onClick={() => setTab("active")}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer flex items-center gap-2 ${
              tab === "active"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Clock className="w-4 h-4" />
            My Active Pitches ({pendingPitches.length})
          </button>
          <button
            onClick={() => setTab("deals")}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer flex items-center gap-2 ${
              tab === "deals" ? "bg-emerald-500 text-slate-950" : "text-slate-400 hover:text-white"
            }`}
          >
            <Trophy className="w-4 h-4" />
            Won Deals ({wonCount})
          </button>
        </div>

        {tab === "radar" && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter requests..."
                className="pl-9 pr-3 py-2 rounded-xl bg-[#11151e] border border-white/10 focus:border-emerald-400/50 focus:outline-none text-sm text-white w-48"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#11151e] border border-white/10 focus:border-emerald-400/50 focus:outline-none text-sm text-white"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 rounded-2xl bg-[#11151e] animate-pulse" />
          ))}
        </div>
      ) : tab === "radar" ? (
        filteredRequests.length === 0 ? (
          <div className="rounded-3xl bg-[#11151e] border border-white/10 p-12 text-center space-y-2">
            <p className="text-white font-bold">No open requests right now</p>
            <p className="text-xs text-slate-400">
              Stay online — new buyer requests appear here and ping you the instant they are posted.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filteredRequests.map((req) => {
              const existing = myPendingPitchByRequest.get(req.id);
              return (
                <RequestCard
                  key={req.id}
                  request={req}
                  myPitchPrice={existing?.price ?? null}
                  action={
                    <button
                      onClick={() => setSelectedRequest(req)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                        existing
                          ? "bg-white/10 hover:bg-white/15 text-white border border-white/15"
                          : "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                      }`}
                    >
                      <Send className="w-3.5 h-3.5" />
                      {existing ? "Edit Pitch" : "Pitch Offer"}
                    </button>
                  }
                />
              );
            })}
          </div>
        )
      ) : tab === "active" ? (
        pendingPitches.length === 0 ? (
          <div className="rounded-3xl bg-[#11151e] border border-white/10 p-12 text-center space-y-2">
            <p className="text-white font-bold">No active pending pitches</p>
            <p className="text-xs text-slate-400">
              Switch to the Live Radar tab and send a pitch on an open buyer request!
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {pendingPitches.map((pitch) => (
              <div
                key={pitch.id}
                className="rounded-2xl bg-[#11151e] border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="text-xs text-emerald-400 font-bold uppercase tracking-wider">
                    Pending Buyer Decision
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {pitch.request?.title || "Buy Request"}
                  </h3>
                  <p className="text-xs text-slate-400">“{pitch.message}”</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 pt-1">
                    <span className="font-mono font-bold text-emerald-400">
                      Your offer: {formatCurrency(pitch.price)}
                    </span>
                    <span>· ETA {formatEta(pitch.etaMinutes)}</span>
                    {pitch.request && (
                      <span>
                        · Buyer budget {formatCurrency(pitch.request.budgetMin)}–
                        {formatCurrency(pitch.request.budgetMax)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {pitch.request && (
                    <button
                      onClick={() => setSelectedRequest(pitch.request!)}
                      className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
                    >
                      Edit Offer
                    </button>
                  )}
                  <button
                    onClick={() => handleWithdraw(pitch)}
                    className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-white/10 text-xs font-semibold cursor-pointer"
                  >
                    Withdraw
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : completedOrDeclinedPitches.length === 0 ? (
        <div className="rounded-3xl bg-[#11151e] border border-white/10 p-12 text-center space-y-2">
          <p className="text-white font-bold">No completed or won deals yet</p>
          <p className="text-xs text-slate-400">
            When a buyer accepts your pitch, your locked deal will appear here immediately.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {completedOrDeclinedPitches.map((pitch) => {
            const won = pitch.status === "accepted";
            return (
              <div
                key={pitch.id}
                className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  won
                    ? "bg-emerald-950/35 border-emerald-400/50"
                    : "bg-[#11151e]/70 border-white/[0.07] opacity-75"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    {won ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500 text-slate-950">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Deal Won · {pitch.request?.status === "fulfilled" ? "Fulfilled" : "Matched"}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400">
                        <XCircle className="w-3.5 h-3.5" />
                        Not Selected
                      </span>
                    )}
                    {pitch.request?.buyer?.name && (
                      <span className="text-xs text-slate-400">
                        Buyer: <strong className="text-slate-200">{pitch.request.buyer.name}</strong>
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {pitch.request?.title || "Buy Request"}
                  </h3>
                  <div className="text-xs text-slate-300 flex flex-wrap items-center gap-3">
                    <span className="font-mono font-bold text-emerald-400">
                      {formatCurrency(pitch.price)}
                    </span>
                    <span>· ETA {formatEta(pitch.etaMinutes)}</span>
                    {pitch.request?.location && <span>· Deliver to {pitch.request.location}</span>}
                  </div>
                </div>

                {pitch.request && (
                  <Link
                    href={`/buyer/requests/${pitch.request.id}`}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold shrink-0"
                  >
                    View Order Room
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}

      <PitchModal
        request={selectedRequest}
        existingPitch={
          selectedRequest ? myPendingPitchByRequest.get(selectedRequest.id) ?? null : null
        }
        onClose={() => setSelectedRequest(null)}
        onSubmitted={(pitch, updatedRequest) => {
          setMyPitches((prev) => [
            { ...pitch, request: updatedRequest },
            ...prev.filter((p) => p.id !== pitch.id),
          ]);
          setOpenRequests((prev) =>
            prev.map((r) => (r.id === updatedRequest.id ? updatedRequest : r))
          );
          pushToast({
            tone: "emerald",
            title: "Pitch Sent Live!",
            message: `Your ${formatCurrency(pitch.price)} offer (${formatEta(
              pitch.etaMinutes
            )} ETA) was delivered to the buyer.`,
          });
        }}
      />
    </div>
  );
}

export default function SellerPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="h-40 rounded-3xl bg-[#11151e] animate-pulse" />
        </div>
      }
    >
      <SellerDispatchConsoleInner />
    </Suspense>
  );
}
