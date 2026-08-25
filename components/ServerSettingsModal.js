"use client";

import { useState } from "react";
import { Copy, Check, UserMinus, Trash2 } from "lucide-react";
import Modal from "./Modal";

export default function ServerSettingsModal({
  open,
  onClose,
  server,
  isOwner,
  onUpdate,
  onDelete,
  onLeave
}) {
  const [name, setName] = useState(server?.name || "");
  const [icon, setIcon] = useState(server?.iconURL || "");
  const [copied, setCopied] = useState(false);

  const inviteLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/invite/${server?.inviteCode}`
      : `invite/${server?.inviteCode}`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {
      /* clipboard may be blocked */
    }
  };

  const save = () => {
    onUpdate({ name: name.trim(), iconURL: icon.trim() });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={server?.name || "Server"}
      subtitle={isOwner ? "Manage your server" : "Server info"}
    >
      <div className="field">
        <label>Invite link</label>
        <div className="invite-box">
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {inviteLink}
          </span>
          <button className="icon-btn" onClick={copyCode} title="Copy link">
            {copied ? <Check size={18} /> : <Copy size={18} />}
          </button>
        </div>
        <p
          style={{
            color: "var(--text-muted)",
            fontSize: 12.5,
            marginTop: 6
          }}
        >
          Share this link so friends can join your server.
        </p>
      </div>

      {isOwner && (
        <>
          <div className="field">
            <label>Server name</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Icon URL</label>
            <input
              className="input"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="https://..."
            />
          </div>
        </>
      )}

      <div className="modal-actions">
        {isOwner ? (
          <>
            <button
              className="btn btn-danger"
              style={{ marginRight: "auto" }}
              onClick={() => {
                if (
                  confirm(
                    "Delete this server? This cannot be undone."
                  )
                )
                  onDelete();
              }}
            >
              <Trash2 size={16} /> Delete server
            </button>
            <button className="btn btn-ghost" onClick={onClose}>
              Close
            </button>
            <button className="btn btn-primary" onClick={save}>
              Save
            </button>
          </>
        ) : (
          <>
            <button
              className="btn btn-danger"
              style={{ marginRight: "auto" }}
              onClick={() => {
                if (confirm("Leave this server?")) onLeave();
              }}
            >
              <UserMinus size={16} /> Leave server
            </button>
            <button className="btn btn-ghost" onClick={onClose}>
              Close
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
