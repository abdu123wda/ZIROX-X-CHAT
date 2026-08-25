"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { LogIn } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await login(email, password);
      const invite = new URLSearchParams(
        typeof window !== "undefined" ? window.location.search : ""
      ).get("invite");
      router.push(invite ? `/invite/${invite}` : "/home");
    } catch (e) {
      setErr(
        e.code === "auth/invalid-credential"
          ? "Invalid email or password."
          : e.message || "Login failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <ThemeToggle />
      <motion.form
        className="auth-card"
        onSubmit={submit}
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
        <h2 style={{ fontSize: 24, fontWeight: 800 }}>Welcome back</h2>
        <p className="auth-sub">Log in to continue to your communities.</p>

        <div className="field">
          <label>Email</label>
          <input
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>
        <div className="field">
          <label>Password</label>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </div>
        {err && <div className="error-text">{err}</div>}

        <button
          className="btn btn-primary"
          style={{ width: "100%" }}
          disabled={loading}
        >
          {loading ? <span className="spinner" /> : <LogIn size={18} />} Log in
        </button>

        <div className="auth-switch">
          Need an account? <Link href="/register">Sign up</Link>
        </div>
      </motion.form>
    </div>
  );
}
