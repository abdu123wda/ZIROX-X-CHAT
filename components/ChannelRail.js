"use client";

import { Plus, Settings, Trash2, Hash, Volume2 } from "lucide-react";
import Avatar from "./Avatar";

export default function ChannelRail({
  server,
  channels,
  activeChannelId,
  activeVoiceChannelId,
  onSelect,
  onCreateText,
  onCreateVoice,
  onDeleteChannel,
  isOwner,
  onOpenServerSettings,
  profile,
  onOpenSettings
}) {
  const textChannels = channels.filter((c) => c.type !== "voice");
  const voiceChannels = channels.filter((c) => c.type === "voice");

  const renderItem = (c, active, icon) => (
    <div
      key={c.id}
      className={`channel-item ${active ? "active" : ""}`}
      onClick={() => onSelect(c)}
    >
      {icon}
      <span
        style={{
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap"
        }}
      >
        {c.name}
      </span>
      {isOwner && (
        <span className="ch-actions" onClick={(e) => e.stopPropagation()}>
          <button
            className="icon-btn danger"
            title="Delete channel"
            onClick={() => onDeleteChannel(c.id)}
          >
            <Trash2 size={15} />
          </button>
        </span>
      )}
    </div>
  );

  return (
    <div className="channel-rail">
      <div className="channel-header" onClick={onOpenServerSettings}>
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap"
          }}
        >
          {server?.name || "Server"}
        </span>
        <Settings size={18} />
      </div>

      <div className="channel-list">
        {/* Text channels */}
        <div className="channel-cat">
          <span>Text Channels</span>
          {isOwner && (
            <button
              className="icon-btn"
              onClick={(e) => {
                e.stopPropagation();
                onCreateText();
              }}
              title="Create text channel"
            >
              <Plus size={16} />
            </button>
          )}
        </div>
        {textChannels.map((c) =>
          renderItem(
            c,
            activeChannelId === c.id,
            <Hash size={18} className="hash" />
          )
        )}
        {textChannels.length === 0 && (
          <div style={{ color: "var(--text-muted)", fontSize: 13, padding: "8px 10px" }}>
            No text channels yet.
          </div>
        )}

        {/* Voice channels */}
        <div className="channel-cat" style={{ marginTop: 14 }}>
          <span>Voice Channels</span>
          {isOwner && (
            <button
              className="icon-btn"
              onClick={(e) => {
                e.stopPropagation();
                onCreateVoice();
              }}
              title="Create voice channel"
            >
              <Plus size={16} />
            </button>
          )}
        </div>
        {voiceChannels.map((c) =>
          renderItem(
            c,
            activeVoiceChannelId === c.id,
            <Volume2 size={18} className="hash" />
          )
        )}
        {voiceChannels.length === 0 && (
          <div style={{ color: "var(--text-muted)", fontSize: 13, padding: "8px 10px" }}>
            No voice channels yet.
          </div>
        )}
      </div>

      <div className="user-panel" onClick={onOpenSettings}>
        <Avatar name={profile?.username} src={profile?.photoURL} size={40} />
        <div className="meta">
          <div className="name">{profile?.username || "User"}</div>
          <div className="sub">
            {profile?.status === "offline" ? "Offline" : "Online"}
          </div>
        </div>
      </div>
    </div>
  );
}
