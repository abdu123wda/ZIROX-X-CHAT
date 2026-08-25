"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Hash, Send, Pencil, Trash2 } from "lucide-react";
import Avatar from "./Avatar";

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

export default function ChatArea({
  server,
  channel,
  messages,
  currentUserId,
  onSend,
  onEdit,
  onDelete
}) {
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const submit = () => {
    if (!text.trim() || !channel) return;
    onSend(text.trim());
    setText("");
  };

  const saveEdit = () => {
    if (!editText.trim() || !editingId) return;
    onEdit(editingId, editText.trim());
    setEditingId(null);
    setEditText("");
  };

  return (
    <div className="chat">
      <div className="chat-header">
        <Hash className="hash" />
        {channel ? channel.name : "No channel"}
        <span
          style={{
            color: "var(--text-muted)",
            fontWeight: 500,
            fontSize: 13,
            marginLeft: "auto"
          }}
        >
          {server?.name}
        </span>
      </div>

      {channel ? (
        <>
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

                    {editingId === m.id ? (
                      <div
                        style={{ display: "flex", gap: 8, marginTop: 4 }}
                      >
                        <input
                          className="input"
                          autoFocus
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveEdit();
                            if (e.key === "Escape") setEditingId(null);
                          }}
                        />
                        <button className="btn btn-primary" onClick={saveEdit}>
                          Save
                        </button>
                        <button
                          className="btn btn-ghost"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="content">
                        {m.content}
                        {m.edited && <span className="edited"> (edited)</span>}
                      </div>
                    )}
                  </div>

                  {!editingId && m.senderId === currentUserId && (
                    <div className="msg-actions">
                      <button
                        className="icon-btn"
                        title="Edit"
                        onClick={() => {
                          setEditingId(m.id);
                          setEditText(m.content);
                        }}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        className="icon-btn danger"
                        title="Delete"
                        onClick={() => onDelete(m.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
            <div ref={endRef} />
          </div>

          <div className="composer">
            <div className="composer-box">
              <textarea
                rows={1}
                placeholder={`Message #${channel.name}`}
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
        </>
      ) : (
        <div className="empty-state">
          <Hash size={42} />
          <div>
            <h3>No channel selected</h3>
            <p>Create or pick a channel to start chatting.</p>
          </div>
        </div>
      )}
    </div>
  );
}
