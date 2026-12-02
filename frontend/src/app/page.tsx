"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Radio,
  ShoppingBag,
  Store,
  Zap,
  ArrowRight,
  Search,
  CheckCircle2,
  Timer,
  ShieldCheck,
} from "lucide-react";
import { api } from "@/lib/api";
import { BuyRequest, CATEGORIES } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { useSocket } from "@/context/SocketContext";
import { RequestCard } from "@/components/RequestCard";

export default function HomePage() {
  const router = useRouter();
  const { user, demoLogin } = useAuth();
  const { socket, onlineSellersCount, pushToast } = useSocket();
  const [requests, setRequests] = useState<BuyRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [demoLoading, setDemoLoading] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await api.listRequests({
          status: "open",
          category: category === "all" ? undefined : category,
          search: search.trim() || undefined,
        });
        if (active) setRequests(res.requests);
      } catch {
        // ignore transient load failure
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [category, search]);

  // Real-time feed sync via Socket.IO
  useEffect(() => {
    if (!socket) return;

    const handleCreated = (req: BuyRequest) => {
      if (category !== "all" && req.category !== category) return;
      setRequests((prev) => [req, ...prev.filter((r) => r.id !== req.id)]);
    };

    const handleUpdated = (req: BuyRequest) => {
      setRequests((prev) => {
        if (req.status !== "open") {
          return prev.filter((r) => r.id !== req.id);
        }
        return prev.map((r) => (r.id === req.id ? req : r));
      });
    };

    socket.on("request:created", handleCreated);
    socket.on("request:updated", handleUpdated);
    return () => {
      socket.off("request:created", handleCreated);
      socket.off("request:updated", handleUpdated);
    };
  }, [socket, category]);

  const handleQuickDemo = async (email: string, destination: string, label: string) => {
    setDemoLoading(email);
    try {
      await demoLogin(email);
      pushToast({
        tone: "emerald",
        title: `Signed in as ${label}`,
        message: "Tip: Open another tab as the opposite role to see live Uber-style pings!",
      });
      router.push(destination);
    } catch (err) {
      pushToast({
        tone: "rose",
        title: "Demo login failed",
        message: err instanceof Error ? err.message : "Make sure the Express API is running",
      });
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#121826] via-[#0d111a] to-[#091314] p-7 sm:p-11">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-24 -bottom-24 w-80 h-80 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />

        <div className="relative grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              Uber-Style Reverse Commerce · MENN Stack + Socket.IO
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.1]">
              Post what you want to buy.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                Watch sellers pitch live.
              </span>
            </h1>

            <p className="text-slate-300 text-base sm:text-lg max-w-2xl leading-relaxed">
              Skip endless catalog scrolling. Broadcast your exact item, budget, and delivery
              urgency — nearby online sellers get pinged instantly and compete with their best
              price and ETA.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {user ? (
                <Link
                  href={user.role === "buyer" ? "/buyer" : "/seller"}
                  className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition-colors flex items-center gap-2"
                >
                  Open My {user.role === "buyer" ? "Buyer Hub" : "Seller Dispatch"}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <button
                    onClick={() => handleQuickDemo("buyer@listdem.app", "/buyer", "Alex (Demo Buyer)")}
                    disabled={Boolean(demoLoading)}
                    className="px-5 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer flex items-center gap-2"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    {demoLoading === "buyer@listdem.app"
                      ? "Launching Buyer..."
                      : "Try Live as Buyer (Alex)"}
                  </button>
                  <button
                    onClick={() =>
                      handleQuickDemo("seller@listdem.app", "/seller", "Maya's Tech Hub (Demo Seller)")
                    }
                    disabled={Boolean(demoLoading)}
                    className="px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 disabled:opacity-60 text-white border border-white/15 font-bold text-sm transition-colors cursor-pointer flex items-center gap-2"
                  >
                    <Store className="w-4 h-4 text-emerald-400" />
                    {demoLoading === "seller@listdem.app"
                      ? "Launching Seller..."
                      : "Try Live as Seller (Maya)"}
                  </button>
                </>
              )}
              <Link
                href="/auth"
                className="px-4 py-3.5 rounded-2xl text-slate-300 hover:text-white text-sm font-semibold transition-colors"
              >
                All accounts / Sign up →
              </Link>
            </div>
          </div>

          {/* Live Radar Telemetry Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-[#080b12]/90 border border-white/10 p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 flex items-center justify-center">
                    <span className="absolute inset-0 rounded-full border border-emerald-400/40 animate-radar" />
                    <span className="absolute inset-0 rounded-full border border-emerald-400/30 animate-radar-delayed" />
                    <div className="w-9 h-9 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center">
                      <Zap className="w-4 h-4 text-emerald-400" />
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                      Dispatch Radar Active
                    </div>
                    <div className="text-sm text-slate-300">
                      <span className="font-extrabold text-white">{onlineSellersCount}</span>{" "}
                      verified sellers listening now
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Open Requests
                  </div>
                  <div className="text-xl font-extrabold font-mono text-white mt-0.5">
                    {requests.length}
                  </div>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Online Sellers
                  </div>
                  <div className="text-xl font-extrabold font-mono text-emerald-400 mt-0.5">
                    {onlineSellersCount}
                  </div>
                </div>
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Avg Pitch
                  </div>
                  <div className="text-xl font-extrabold font-mono text-sky-400 mt-0.5">
                    &lt; 2m
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 text-xs text-slate-300 pt-1">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  Buyers broadcast item specs, budget & urgency
                </div>
                <div className="flex items-center gap-2.5">
                  <Timer className="w-4 h-4 text-sky-400 shrink-0" />
                  Online sellers get real-time alerts & pitch price + ETA
                </div>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                  Buyer picks the winning pitch to lock the deal instantly
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Marketplace Feed */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Buy Requests
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Real-time reverse listings currently open for competing seller pitches
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search requests..."
                className="pl-9 pr-3.5 py-2 rounded-xl bg-[#11151e] border border-white/10 focus:border-emerald-400/50 focus:outline-none text-sm text-white placeholder:text-slate-500 w-52"
              />
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-[#11151e] border border-white/10 focus:border-emerald-400/50 focus:outline-none text-sm text-white"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-52 rounded-2xl bg-[#11151e] border border-white/[0.06] animate-pulse"
              />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-2xl bg-[#11151e] border border-white/10 p-12 text-center space-y-3">
            <p className="text-slate-300 font-semibold">No open buy requests match your filter.</p>
            <Link
              href="/buyer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
            >
              Post the first request
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {requests.map((req) => (
              <RequestCard
                key={req.id}
                request={req}
                action={
                  user?.role === "seller" ? (
                    <Link
                      href={`/seller?pitch=${req.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors"
                    >
                      Pitch Offer
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <Link
                      href={`/buyer/requests/${req.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition-colors"
                    >
                      Inspect Live Pitches
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )
                }
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
