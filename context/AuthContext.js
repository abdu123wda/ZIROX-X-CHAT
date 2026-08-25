"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // session user (uid, username, email, ...)
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const { user } = await api.me();
      if (user) {
        setUser(user);
        setProfile(user);
        return user;
      }
      setUser(null);
      setProfile(null);
      return null;
    } catch {
      setUser(null);
      setProfile(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const register = async (email, password, username) => {
    const { user } = await api.register(email, password, username);
    await refreshProfile();
    return user;
  };

  const login = async (identifier, password) => {
    await api.login(identifier, password);
    await refreshProfile();
  };

  const logout = () => api.logout();

  const updateProfileFields = async (data) => {
    // stored server-side on the user doc; for the JSON demo we keep it simple:
    // persist photoURL/status via a lightweight PATCH through /api/auth/me.
    await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data)
    });
    await refreshProfile();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        register,
        login,
        logout,
        refreshProfile,
        updateProfileFields
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
