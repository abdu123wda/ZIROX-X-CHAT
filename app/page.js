"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { MessageCircle, Users, Hash, Zap } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function LandingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace("/home");
  }, [user, loading, router]);

  return (
    <div className="landing">
      <ThemeToggle />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 22
        }}
      >
        <span
          className="float"
          style={{
            width: 54,
            height: 54,
            borderRadius: 16,
            background: "var(--bg-3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <Logo size={34} />
        </span>
        <span style={{ fontWeight: 800, fontSize: 30, letterSpacing: "-0.02em" }}>
          Zirox
        </span>
      </motion.div>

      <motion.h1
        className="hero-title pulse"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, delay: 0.1 }}
      >
        Talk. Build. Belong.
      </motion.h1>

      <motion.p
        className="hero-sub"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        A simple, fast community platform. Create servers, open text channels
        and chat in real time — no clutter, just conversation.
      </motion.p>

      <motion.div
        className="cta-row"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Link href="/register" className="btn btn-primary">
          Get started
        </Link>
        <Link href="/login" className="btn btn-ghost">
          Log in
        </Link>
      </motion.div>

      <motion.div
        style={{
          display: "flex",
          gap: 26,
          marginTop: 54,
          flexWrap: "wrap",
          justifyContent: "center",
          maxWidth: 760
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.55 }}
      >
        {[
          { icon: <Users size={20} />, t: "Servers & members" },
          { icon: <Hash size={20} />, t: "Text channels" },
          { icon: <MessageCircle size={20} />, t: "Real-time chat" },
          { icon: <Zap size={20} />, t: "Fast & simple" }
        ].map((f) => (
          <div
            key={f.t}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              color: "var(--text-muted)",
              fontWeight: 600,
              fontSize: 14
            }}
          >
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: "var(--bg-2)",
                border: "1px solid var(--border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--primary)"
              }}
            >
              {f.icon}
            </span>
            {f.t}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
