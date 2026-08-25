"use client";

import { Plus, Compass, Home, Users } from "lucide-react";
import Logo from "./Logo";

export default function ServerRail({
  servers,
  activeServerId,
  view,
  onSelect,
  onHome,
  onFriends,
  onCreate,
  onJoin
}) {
  return (
    <div className="server-rail">
      <div className="server-pill brand-pill" title="Zirox">
        <Logo size={24} />
      </div>
      <div className="rail-divider" />

      <button
        className={`server-pill ${view === "servers" && !activeServerId ? "active" : ""}`}
        onClick={onHome}
        title="Home"
      >
        <span className="pill-indicator" />
        <Home size={22} />
      </button>

      <button
        className={`server-pill ${view === "friends" ? "active" : ""}`}
        onClick={onFriends}
        title="Friends & Messages"
        style={{ color: "var(--accent)" }}
      >
        <span className="pill-indicator" />
        <Users size={22} />
      </button>

      <div className="rail-divider" />

      {servers.map((s) => (
        <button
          key={s.id}
          className={`server-pill ${activeServerId === s.id ? "active" : ""}`}
          onClick={() => onSelect(s.id)}
          title={s.name}
        >
          <span className="pill-indicator" />
          {s.iconURL ? (
            <img src={s.iconURL} alt={s.name} />
          ) : (
            s.name.charAt(0).toUpperCase()
          )}
        </button>
      ))}

      <button
        className="rail-add"
        onClick={onCreate}
        title="Create a server"
      >
        <Plus size={24} />
      </button>
      <button
        className="rail-add"
        onClick={onJoin}
        title="Join a server"
        style={{ color: "var(--accent)" }}
      >
        <Compass size={22} />
      </button>
    </div>
  );
}
