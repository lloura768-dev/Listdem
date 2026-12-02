"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Radio, ShoppingBag, Store, LogOut, Zap, Power } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useSocket } from "@/context/SocketContext";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, toggleSellerOnline } = useAuth();
  const { connected, onlineSellersCount, pushToast } = useSocket();
  const [toggling, setToggling] = useState(false);

  const handleToggleOnline = async () => {
    if (!user || user.role !== "seller" || toggling) return;
    setToggling(true);
    try {
      const updated = await toggleSellerOnline();
      if (updated) {
        pushToast({
          tone: updated.isOnline ? "emerald" : "amber",
          title: updated.isOnline ? "You are now ONLINE" : "You are now OFFLINE",
          message: updated.isOnline
            ? "Live buyer requests will ping your dispatch radar immediately."
            : "Live dispatch pings paused until you go back online.",
        });
      }
    } catch (err) {
      pushToast({
        tone: "rose",
        title: "Status update failed",
        message: err instanceof Error ? err.message : "Could not toggle status",
      });
    } finally {
      setToggling(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const navLinkClass = (active: boolean) =>
    `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
      active
        ? "bg-white/10 text-white"
        : "text-slate-400 hover:text-white hover:bg-white/5"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#080a0f]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="relative w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center">
              <Zap className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white">
                List<span className="text-emerald-400">dem</span>
              </span>
              <span className="hidden sm:inline-block ml-2 text-[10px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded bg-white/5 text-slate-400 border border-white/10">
                Reverse Market
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <Link href="/" className={navLinkClass(pathname === "/")}>
              <Radio className="w-4 h-4" />
              Live Feed
            </Link>
            <Link href="/buyer" className={navLinkClass(pathname.startsWith("/buyer"))}>
              <ShoppingBag className="w-4 h-4" />
              Buyer Hub
            </Link>
            <Link href="/seller" className={navLinkClass(pathname.startsWith("/seller"))}>
              <Store className="w-4 h-4" />
              Seller Dispatch
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-xs text-slate-300"
            title={connected ? "Connected to real-time dispatch server" : "Connecting to live server..."}
          >
            <span className="relative flex h-2 w-2">
              {connected && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  connected ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            </span>
            <span className="font-semibold text-white">{onlineSellersCount}</span>
            <span className="text-slate-400">sellers online</span>
          </div>

          {user ? (
            <div className="flex items-center gap-2.5">
              {user.role === "seller" && (
                <button
                  onClick={handleToggleOnline}
                  disabled={toggling}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                    user.isOnline
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30"
                      : "bg-slate-800 text-slate-400 border-white/10 hover:text-white"
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  {user.isOnline ? "ONLINE" : "OFFLINE"}
                </button>
              )}

              <Link
                href={user.role === "buyer" ? "/buyer" : "/seller"}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 hover:border-white/20 transition-colors"
              >
                <div
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                    user.role === "buyer"
                      ? "bg-sky-500/20 text-sky-300"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-semibold text-white max-w-[120px] truncate">
                    {user.role === "seller" && user.sellerProfile?.storeName
                      ? user.sellerProfile.storeName
                      : user.name}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    {user.role}
                  </div>
                </div>
              </Link>

              <button
                onClick={handleLogout}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors"
            >
              Sign In / Demo
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
