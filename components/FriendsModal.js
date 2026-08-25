"use client";

import { useEffect, useState } from "react";
import { UserPlus, Check, X } from "lucide-react";
import Modal from "./Modal";
import Avatar from "./Avatar";
import { api } from "@/lib/api";

export default function FriendsModal({ open, onClose, onOpenDm }) {
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [username, setUsername] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    try {
      const d = await api.listFriends();
      setFriends(d.friends || []);
      setIncoming(d.incoming || []);
      setOutgoing(d.outgoing || []);
    } catch (e) {
      setErr(e.message || "Could not load friends.");
    }
  };

  useEffect(() => {
    if (open) {
      setErr("");
      refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const send = async () => {
    if (!username.trim()) return;
    setBusy(true);
    setErr("");
    try {
      await api.sendFriendRequest(username.trim());
      setUsername("");
      await refresh();
    } catch (e) {
      setErr(e.message || "Could not send request.");
    } finally {
      setBusy(false);
    }
  };

  const respond = async (uid, action) => {
    try {
      await api.respondFriend(uid, action);
      await refresh();
    } catch (e) {
      setErr(e.message || "Action failed.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Friends"
      subtitle="Add friends and chat with them directly."
    >
      <div className="field">
        <label>Add friend by username</label>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            className="input"
            value={username}
            placeholder="e.g. johndoe"
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
          />
          <button
            className="btn btn-primary"
            onClick={send}
            disabled={busy || !username.trim()}
          >
            <UserPlus size={16} /> Send
          </button>
        </div>
      </div>

      {err && <div className="error-text">{err}</div>}

      {incoming.length > 0 && (
        <div className="friend-section">
          <div className="friend-section-title">Incoming requests</div>
          {incoming.map((f) => (
            <div className="friend-row" key={f.uid}>
              <Avatar name={f.username} size={36} />
              <div className="f-meta">
                <div className="f-name">{f.username}</div>
              </div>
              <div className="f-actions">
                <button
                  className="icon-btn"
                  title="Accept"
                  onClick={() => respond(f.uid, "accept")}
                >
                  <Check size={18} />
                </button>
                <button
                  className="icon-btn danger"
                  title="Decline"
                  onClick={() => respond(f.uid, "decline")}
                >
                  <X size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {outgoing.length > 0 && (
        <div className="friend-section">
          <div className="friend-section-title">Outgoing requests</div>
          {outgoing.map((f) => (
            <div className="friend-row" key={f.uid}>
              <Avatar name={f.username} size={36} />
              <div className="f-meta">
                <div className="f-name">{f.username}</div>
                <div className="f-sub">Pending…</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="friend-section">
        <div className="friend-section-title">Friends — {friends.length}</div>
        {friends.length === 0 && (
          <div className="friend-empty">No friends yet. Send a request above!</div>
        )}
        {friends.map((f) => (
          <div className="friend-row" key={f.uid}>
            <Avatar name={f.username} size={36} />
            <div className="f-meta">
              <div className="f-name">{f.username}</div>
            </div>
            <div className="f-actions">
              <button
                className="btn btn-ghost"
                onClick={() => {
                  onOpenDm(f.uid, f.username);
                  onClose();
                }}
              >
                Message
              </button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
