"use client";

import Avatar from "./Avatar";

export default function MemberRail({ members }) {
  const online = members.filter((m) => m.online);
  const owners = online.filter((m) => m.role === "owner");
  const others = online.filter((m) => m.role !== "owner");

  const Row = ({ m }) => (
    <div className="member-row">
      <Avatar name={m.username} src={m.photoURL} size={36} status="online" />
      <div className="m-meta">
        <div className="m-name">{m.username}</div>
        <div className="m-role">{m.role === "owner" ? "Owner" : "Member"}</div>
      </div>
      {m.role === "owner" && <span className="role-badge owner">Owner</span>}
    </div>
  );

  return (
    <div className="member-rail">
      <div className="member-group-title">Online — {online.length}</div>
      {owners.map((m) => (
        <Row key={m.id} m={m} />
      ))}
      {others.map((m) => (
        <Row key={m.id} m={m} />
      ))}
      {online.length === 0 && (
        <div style={{ color: "var(--text-muted)", fontSize: 13, padding: 8 }}>
          No members online.
        </div>
      )}
    </div>
  );
}
