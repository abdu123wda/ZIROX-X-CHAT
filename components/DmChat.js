"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, ArrowLeft } from "lucide-react";
import Avatar from "./Avatar";
import { api } from "@/lib/api";

function formatTime(ts) {
  if (!ts) return "";
  try {
    const d = new Date(Number(ts));
    if (isNaN(d.getTime())) return "";
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch (e) {
    return "";
  }
}

export default function DmChat({ friendUid, friendName, currentUserId, onBack }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const msgs = await api.listDmMessages(friendUid);
        if (active) setMessages(msgs);
      } catch {
        /* ignore */
      }
    };
    load();
    const id = setInterval(load, 1500);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [friendUid]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const submit = async () => {
    if (!text.trim()) return;
    try {
      await api.sendDm(friendUid, text.trim());
      setText("");
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="chat">
      <div className="chat-header">
        <button className="icon-btn" onClick={onBack} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        <Avatar name={friendName} size={28} />
        <span>{friendName}</span>
        <span
          style={{
            color: "var(--text-muted)",
            fontWeight: 500,
            fontSize: 13,
            marginLeft: "auto"
          }}
        >
          Direct Message
        </span>
      </div>

      <div className="messages">
        <AnimatePresence initial={false}>
          {messages.map((m) => (
            <motion.div
              key={m.id}
              className="message"
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <Avatar name={m.username} size={40} />
              <div className="body">
                <div className="head">
                  <span className="author">{m.username}</span>
                  <span className="time">{formatTime(m.createdAt)}</span>
                </div>
                <div className="content">{m.content}</div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={endRef} />
      </div>

      <div className="composer">
        <div className="composer-box">
          <textarea
            rows={1}
            placeholder={`Message ${friendName}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
          />
          <button
            className="btn btn-primary"
            style={{ padding: "10px 14px" }}
            onClick={submit}
            disabled={!text.trim()}
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
