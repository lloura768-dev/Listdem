"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Radio, ArrowRight, ShoppingBag, MessageSquare, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import { BuyRequest } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { useSocket } from "@/context/SocketContext";
import { RequestCard } from "@/components/RequestCard";
import { CreateRequestModal } from "@/components/CreateRequestModal";

export default function BuyerHubPage() {
  const router = useRouter();
  const { user, loading: authLoading, demoLogin } = useAuth();
  const { socket, onlineSellersCount, pushToast } = useSocket();

  const [requests, setRequests] = useState<BuyRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== "buyer") {
      setLoading(false);
      return;
    }

    let active = true;
    api
      .myRequests()
      .then((res) => {
        if (active) setRequests(res.requests);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, authLoading]);

  // Live update pitch counts & statuses when sellers pitch or requests update
  useEffect(() => {
    if (!socket || !user || user.role !== "buyer") return;

    const handleUpdated = (updated: BuyRequest) => {
      if (updated.buyerId !== user.id) return;
      setRequests((prev) => {
        const exists = prev.some((r) => r.id === updated.id);
        return exists ? prev.map((r) => (r.id === updated.id ? updated : r)) : [updated, ...prev];
      });
    };

    socket.on("request:updated", handleUpdated);
    return () => {
      socket.off("request:updated", handleUpdated);
    };
  }, [socket, user]);

  if (!authLoading && (!user || user.role !== "buyer")) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="rounded-3xl bg-[#11151e] border border-white/10 p-8 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center">
            <ShoppingBag className="w-7 h-7 text-sky-400" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white">Buyer Hub</h1>
            <p className="text-sm text-slate-400 mt-2">
              {user?.role === "seller"
                ? "You are currently signed in as a Seller. Switch to a Buyer account to broadcast buy requests."
                : "Sign in as a Buyer to broadcast what you want to buy and receive live competing pitches."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              onClick={async () => {
                await demoLogin("buyer@listdem.app");
                pushToast({
                  tone: "emerald",
                  title: "Switched to Alex (Demo Buyer)",
                  message: "Broadcast a new request to ping online sellers!",
                });
              }}
              className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
            >
              Switch to Demo Buyer (Alex)
            </button>
            <Link
              href="/auth"
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm"
            >
              Sign In / Create Buyer Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const openCount = requests.filter((r) => r.status === "open").length;
  const totalPitches = requests.reduce((sum, r) => sum + (r.pitchCount || 0), 0);
  const matchedCount = requests.filter(
    (r) => r.status === "matched" || r.status === "fulfilled"
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            {onlineSellersCount} Online Sellers Ready to Pitch
          </div>
          <h1 className="text-3xl font-extrabold text-white">Buyer Hub</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Post what you want to buy and pick the winning seller pitch in real time.
          </p>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Post Buy Request
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#11151e] border border-white/[0.08] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Radio className="w-4 h-4 text-emerald-400" />
            Live Open Requests
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold font-mono text-white mt-1.5">
            {openCount}
          </div>
        </div>
        <div className="rounded-2xl bg-[#11151e] border border-white/[0.08] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <MessageSquare className="w-4 h-4 text-sky-400" />
            Total Pitches Received
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold font-mono text-white mt-1.5">
            {totalPitches}
          </div>
        </div>
        <div className="rounded-2xl bg-[#11151e] border border-white/[0.08] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-indigo-400" />
            Matched & Fulfilled
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold font-mono text-white mt-1.5">
            {matchedCount}
          </div>
        </div>
      </div>

      {/* My Requests */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white">Your Buy Requests</h2>
        {loading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-52 rounded-2xl bg-[#11151e] border border-white/[0.06] animate-pulse"
              />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-3xl bg-[#11151e] border border-white/10 p-12 text-center space-y-4">
            <p className="text-slate-300 font-semibold">
              You haven&apos;t posted any buy requests yet.
            </p>
            <button
              onClick={() => setCreateOpen(true)}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Broadcast Your First Request
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {requests.map((req) => (
              <RequestCard
                key={req.id}
                request={req}
                action={
                  <Link
                    href={`/buyer/requests/${req.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-bold text-xs transition-colors"
                  >
                    Open Live War Room
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                }
              />
            ))}
          </div>
        )}
      </div>

      <CreateRequestModal
        open={createOpen}
        defaultLocation={user?.location || "Downtown Metro"}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          setRequests((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
          pushToast({
            tone: "emerald",
            title: "Request Dispatched Live!",
            message: `Pinged ${onlineSellersCount} online sellers. Entering your Live War Room...`,
          });
          router.push(`/buyer/requests/${created.id}`);
        }}
      />
    </div>
  );
}
