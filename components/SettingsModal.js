"use client";

import { useRef, useState } from "react";
import { LogOut, Moon, Sun, Upload, X } from "lucide-react";
import Modal from "./Modal";
import Avatar from "./Avatar";
import { useTheme } from "@/context/ThemeContext";
import { api } from "@/lib/api";

export default function SettingsModal({
  open,
  onClose,
  profile,
  onSave,
  onLogout
}) {
  const { theme, toggleTheme } = useTheme();
  const [username, setUsername] = useState(profile?.username || "");
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [status, setStatus] = useState(profile?.status || "online");
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");
  const [saved, setSaved] = useState(false);
  const fileRef = useRef(null);

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setUploading(true);
    try {
      const url = await api.uploadAvatar(file);
      setPhotoURL(url);
    } catch (er) {
      setErr(er.message || "Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const save = () => {
    onSave({
      username: username.trim(),
      bio: bio.trim(),
      photoURL: photoURL.trim(),
      status
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="User settings"
      subtitle="Customize how you appear on Zirox."
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          marginBottom: 18
        }}
      >
        <Avatar name={username} src={photoURL} size={64} status={status} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{username}</div>
          <div style={{ color: "var(--text-muted)", fontSize: 13 }}>
            {status === "offline" ? "Offline" : "Online"}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              <Upload size={15} />
              {uploading ? "Uploading…" : "Upload photo"}
            </button>
            {photoURL && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setPhotoURL("")}
              >
                <X size={15} /> Remove
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={onPick}
            />
          </div>
        </div>
      </div>

      {err && (
        <div className="form-error" style={{ marginBottom: 12 }}>
          {err}
        </div>
      )}

      <div className="field">
        <label>Username</label>
        <input
          className="input"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          maxLength={24}
        />
      </div>

      <div className="field">
        <label>Bio</label>
        <textarea
          className="input"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Tell people about yourself…"
          rows={3}
          maxLength={200}
          style={{ resize: "vertical" }}
        />
      </div>

      <div className="field">
        <label>Profile picture URL (optional)</label>
        <input
          className="input"
          value={photoURL}
          onChange={(e) => setPhotoURL(e.target.value)}
          placeholder="https://… or leave empty to upload"
        />
      </div>

      <div className="field">
        <label>Status</label>
        <select
          className="input"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="online">Online</option>
          <option value="idle">Idle</option>
          <option value="offline">Offline</option>
        </select>
      </div>

      <div
        className="field"
        style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
      >
        <label style={{ margin: 0 }}>Appearance</label>
        <button className="btn btn-ghost" onClick={toggleTheme}>
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
      </div>

      <div className="modal-actions">
        <button
          className="btn btn-danger"
          onClick={onLogout}
          style={{ marginRight: "auto" }}
        >
          <LogOut size={16} /> Log out
        </button>
        {saved && (
          <span style={{ color: "#3ba55d", fontSize: 13, fontWeight: 600 }}>
            Saved!
          </span>
        )}
        <button className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
        <button className="btn btn-primary" onClick={save}>
          Save
        </button>
      </div>
    </Modal>
  );
}
