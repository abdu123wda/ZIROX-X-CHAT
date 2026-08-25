"use client";

export default function Avatar({ src, name = "", size = 40, status }) {
  const initials = name ? name.trim().charAt(0).toUpperCase() : "?";
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {src ? <img src={src} alt={name} /> : initials}
      {status && <span className={`status-dot status-${status}`} />}
    </span>
  );
}
