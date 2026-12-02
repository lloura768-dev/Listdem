"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, Store, Sparkles, ArrowRight, Radio } from "lucide-react";
import { api } from "@/lib/api";
import { CATEGORIES, User, UserRole } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { useSocket } from "@/context/SocketContext";

export default function AuthPage() {
  const router = useRouter();
  const { login, demoLogin, register } = useAuth();
  const { pushToast } = useSocket();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<UserRole>("buyer");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [location, setLocation] = useState("Downtown Metro");
  const [storeName, setStoreName] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["Electronics"]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<User[]>([]);

  useEffect(() => {
    api
      .demoAccounts()
      .then((res) => setDemoAccounts(res.accounts))
      .catch(() => {});
  }, []);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const authedUser =
        mode === "login"
          ? await login(email, password)
          : await register({
              name,
              email,
              password,
              role,
              location,
              storeName: role === "seller" ? storeName : undefined,
              categories: role === "seller" ? selectedCategories : undefined,
            });
      pushToast({
        tone: "emerald",
        title: `Welcome, ${authedUser.name}!`,
        message:
          authedUser.role === "buyer"
            ? "Broadcast a buy request and watch sellers compete live."
            : "Your seller dispatch radar is ready — toggle online to receive live pings.",
      });
      router.push(authedUser.role === "buyer" ? "/buyer" : "/seller");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (account: User) => {
    setError(null);
    setSubmitting(true);
    try {
      const authedUser = await demoLogin(account.email);
      pushToast({
        tone: "emerald",
        title: `Signed in as ${account.sellerProfile?.storeName || account.name}`,
        message: `Switched to ${authedUser.role} mode.`,
      });
      router.push(authedUser.role === "buyer" ? "/buyer" : "/seller");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Auth Form */}
        <div className="lg:col-span-7 rounded-3xl bg-[#11151e] border border-white/10 p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-white">
                {mode === "login" ? "Sign in to Listdem" : "Create your Listdem account"}
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                {mode === "login"
                  ? "Jump back into live requests and competing seller pitches."
                  : "Join as a Buyer to post requests, or as a Seller to pitch live."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#080a0f] border border-white/10">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                mode === "login" ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                mode === "register" ? "bg-white/10 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole("buyer")}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      role === "buyer"
                        ? "bg-sky-500/15 border-sky-400/50 text-white"
                        : "bg-[#080a0f] border-white/10 text-slate-400 hover:border-white/20"
                    }`}
                  >
                    <ShoppingBag className="w-5 h-5 text-sky-400 mb-2" />
                    <div className="font-bold text-sm">I&apos;m a Buyer</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Post requests & pick winning pitches
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("seller")}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      role === "seller"
                        ? "bg-emerald-500/15 border-emerald-400/50 text-white"
                        : "bg-[#080a0f] border-white/10 text-slate-400 hover:border-white/20"
                    }`}
                  >
                    <Store className="w-5 h-5 text-emerald-400 mb-2" />
                    <div className="font-bold text-sm">I&apos;m a Seller</div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Go online & pitch live buyers
                    </div>
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Sam Taylor"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Location / Neighborhood
                    </label>
                    <input
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Downtown Metro"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-sm text-white"
                    />
                  </div>
                </div>

                {role === "seller" && (
                  <div className="space-y-3.5 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Store / Business Name
                      </label>
                      <input
                        type="text"
                        required
                        value={storeName}
                        onChange={(e) => setStoreName(e.target.value)}
                        placeholder="Metro Gadget Express"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Categories You Fulfill
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {CATEGORIES.map((cat) => {
                          const active = selectedCategories.includes(cat);
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => toggleCategory(cat)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                active
                                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/50"
                                  : "bg-[#080a0f] text-slate-400 border-white/10 hover:text-white"
                              }`}
                            >
                              {cat}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#080a0f] border border-white/10 focus:border-emerald-400/60 focus:outline-none text-sm text-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {submitting
                ? "Please wait..."
                : mode === "login"
                ? "Sign In"
                : `Create ${role === "buyer" ? "Buyer" : "Seller"} Account`}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Right: 1-Click Demo Switcher */}
        <div className="lg:col-span-5 rounded-3xl bg-[#11151e] border border-emerald-500/25 p-6 space-y-4">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            Instant 1-Click Demo Accounts
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Want to see the Uber-style live dispatch right away? Open Listdem in two browser
            windows — log in as a <strong className="text-white">Buyer</strong> in one and a{" "}
            <strong className="text-white">Seller</strong> in the other (demo password:{" "}
            <code className="text-emerald-300">demo1234</code>).
          </p>

          <div className="space-y-2.5 pt-1">
            {demoAccounts.map((acc) => (
              <button
                key={acc.id}
                onClick={() => handleDemo(acc)}
                disabled={submitting}
                className="w-full p-3.5 rounded-2xl bg-[#080a0f] hover:bg-white/[0.06] border border-white/10 hover:border-emerald-400/40 transition-all text-left flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-white truncate">
                      {acc.role === "seller" && acc.sellerProfile?.storeName
                        ? acc.sellerProfile.storeName
                        : acc.name}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                        acc.role === "buyer"
                          ? "bg-sky-500/15 text-sky-300"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {acc.role}
                    </span>
                    {acc.role === "seller" && acc.isOnline && (
                      <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
                    )}
                  </div>
                  <div className="text-xs text-slate-400 truncate mt-0.5">{acc.email}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
