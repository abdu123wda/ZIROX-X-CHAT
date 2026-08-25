"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Avatar from "@/components/Avatar";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";

export default function InvitePage({ params }) {
  const { code } = params;
  const { user, loading } = useAuth();
  const router = useRouter();

  const [state, setState] = useState("loading"); // loading | ready | error
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?invite=${code}`);
      return;
    }
    (async () => {
      try {
        const d = await api.resolveInvite(code);
        setInfo(d);
        setState("ready");
      } catch (e) {
        setErr(e.message || "This invite is invalid or expired.");
        setState("error");
      }
    })();
  }, [loading, user, code, router]);

  const join = async () => {
    setBusy(true);
    setErr("");
    try {
      await api.joinServer(code);
      router.replace("/home");
    } catch (e) {
      setErr(e.message || "Could not join this server.");
      setState("error");
      setBusy(false);
    }
  };

  if (state === "loading") {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Loading invite…</p>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="auth-wrap">
        <ThemeToggle />
        <div className="auth-card">
          <h2>Invite</h2>
          <p className="auth-sub">{err}</p>
          <button
            className="btn btn-primary"
            style={{ width: "100%" }}
            onClick={() => router.replace("/home")}
          >
            Go to Zirox
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-wrap">
      <ThemeToggle />
      <motion.div
        className="auth-card"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="auth-logo">
          <span className="mark">
            <Logo size={22} />
          </span>
          <span className="name">Zirox</span>
        </div>
        <h2 style={{ fontSize: 24, fontWeight: 800 }}>You&apos;re invited</h2>
        <p className="auth-sub">
          {user ? "Join the server below to start chatting." : "Log in to accept this invite."}
        </p>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            background: "var(--bg-3)",
            border: "1px solid var(--border)",
            borderRadius: 14,
            padding: 14,
            marginBottom: 18
          }}
        >
          <Avatar name={info?.name || "?"} size={48} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{info?.name}</div>
            <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
              Zirox Server
            </div>
          </div>
        </div>

        <button
          className="btn btn-primary"
          style={{ width: "100%" }}
          onClick={join}
          disabled={busy}
        >
          {busy ? <span className="spinner" /> : "Accept Invite"}
        </button>
        <button
          className="btn btn-ghost"
          style={{ width: "100%", marginTop: 10 }}
          onClick={() => router.replace("/home")}
        >
          Cancel
        </button>
      </motion.div>
    </div>
  );
}
