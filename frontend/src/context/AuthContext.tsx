"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getStoredToken, setStoredToken } from "@/lib/api";
import { User, UserRole } from "@/lib/types";

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  location?: string;
  storeName?: string;
  categories?: string[];
  bio?: string;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  demoLogin: (email: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => void;
  toggleSellerOnline: (nextOnline?: boolean) => Promise<User | null>;
  updateSellerProfile: (payload: {
    location?: string;
    storeName?: string;
    categories?: string[];
    bio?: string;
  }) => Promise<User | null>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const existing = getStoredToken();
    if (!existing) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    try {
      setToken(existing);
      const { user: fetched } = await api.me();
      setUser(fetched);
    } catch {
      setStoredToken(null);
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const demoLogin = useCallback(
    async (email: string) => {
      return login(email, "demo1234");
    },
    [login]
  );

  const register = useCallback(async (input: RegisterInput) => {
    const res = await api.register(input);
    setStoredToken(res.token);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const toggleSellerOnline = useCallback(
    async (nextOnline?: boolean) => {
      if (!user || user.role !== "seller") return null;
      const target = typeof nextOnline === "boolean" ? nextOnline : !user.isOnline;
      const res = await api.updateSellerStatus({ isOnline: target });
      setUser(res.user);
      return res.user;
    },
    [user]
  );

  const updateSellerProfile = useCallback(
    async (payload: {
      location?: string;
      storeName?: string;
      categories?: string[];
      bio?: string;
    }) => {
      if (!user || user.role !== "seller") return null;
      const res = await api.updateSellerStatus(payload);
      setUser(res.user);
      return res.user;
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        demoLogin,
        register,
        logout,
        toggleSellerOnline,
        updateSellerProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
