"use client";

import { useEffect, useState } from "react";
import { UserPlus, Check, X, MessageCircle, UserCheck } from "lucide-react";
import Avatar from "./Avatar";
import DmChat from "./DmChat";
import { api } from "@/lib/api";

export default function FriendsView({ currentUserId }) {
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [selected, setSelected] = useState(null); // { uid, username }
  const [username, setUsername] = useState("");
  const [err, setErr] = useState("");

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
    refresh();
    const id = setInterval(refresh, 3000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = async () => {
    if (!username.trim()) return;
    setErr("");
    try {
      await api.sendFriendRequest(username.trim());
      setUsername("");
      await refresh();
    } catch (e) {
      setErr(e.message || "Could not send request.");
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

  const openDm = (f) => setSelected({ uid: f.uid, username: f.username });

  return (
    <div className="friends-view">
      <div className="friends-list">
        <div className="friends-list-header">
          <span>Friends</span>
        </div>

        <div className="field" style={{ padding: "12px 14px 4px" }}>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              className="input"
              value={username}
              placeholder="Add friend by username"
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
            />
            <button
              className="btn btn-primary"
              onClick={send}
              disabled={!username.trim()}
            >
              <UserPlus size={16} /> Send
            </button>
          </div>
          {err && <div className="error-text">{err}</div>}
        </div>

        <div className="friends-scroll">
          {incoming.length > 0 && (
            <div className="friend-col">
              <div className="friend-col-title incoming">
                Incoming requests · {incoming.length}
              </div>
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

          <div className="friend-col">
            <div className="friend-col-title">
              Direct Messages · {friends.length}
            </div>
            {friends.length === 0 && (
              <div className="friend-empty">
                No friends yet. Send a request above!
              </div>
            )}
            {friends.map((f) => (
              <div
                className={`friend-row clickable ${
                  selected?.uid === f.uid ? "active" : ""
                }`}
                key={f.uid}
                onClick={() => openDm(f)}
              >
                <Avatar name={f.username} size={36} />
                <div className="f-meta">
                  <div className="f-name">{f.username}</div>
                </div>
                <div className="f-actions">
                  <button
                    className="icon-btn"
                    title="Message"
                    onClick={(e) => {
                      e.stopPropagation();
                      openDm(f);
                    }}
                  >
                    <MessageCircle size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {outgoing.length > 0 && (
            <div className="friend-col">
              <div className="friend-col-title">
                <UserCheck size={13} /> Outgoing · {outgoing.length}
              </div>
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
        </div>
      </div>

      <div className="dm-area">
        {selected ? (
          <DmChat
            key={selected.uid}
            friendUid={selected.uid}
            friendName={selected.username}
            currentUserId={currentUserId}
            onBack={() => setSelected(null)}
          />
        ) : (
          <div className="empty-state">
            <div className="empty-card">
              <MessageCircle size={40} style={{ opacity: 0.5 }} />
              <h1>Direct Messages</h1>
              <p>
                Select a friend from the list to start a private conversation.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
