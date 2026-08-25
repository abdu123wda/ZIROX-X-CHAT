"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import Modal from "./Modal";

export default function CreateServerModal({ open, onClose, onCreate }) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");
  const [err, setErr] = useState("");
  const [inviteCode, setInviteCode] = useState(null);
  const [copied, setCopied] = useState(false);

  const submit = async () => {
    if (!name.trim()) {
      setErr("Server name is required");
      return;
    }
    setErr("");
    try {
      const res = await onCreate(name.trim(), icon.trim());
      setInviteCode(res.inviteCode);
    } catch (e) {
      setErr(e.message || "Could not create server.");
    }
  };

  const copyLink = async () => {
    const link =
      typeof window !== "undefined"
        ? `${window.location.origin}/invite/${inviteCode}`
        : `invite/${inviteCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {}
  };

  const close = () => {
    setName("");
    setIcon("");
    setErr("");
    setInviteCode(null);
    setCopied(false);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={inviteCode ? "Server created!" : "Create a server"}
      subtitle={
        inviteCode
          ? "Share this invite link so friends can join."
          : "Your server is where your community hangs out."
      }
    >
      {!inviteCode ? (
        <>
          <div className="field">
            <label>Server name</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. My Community"
            />
          </div>
          <div className="field">
            <label>Icon URL (optional)</label>
            <input
              className="input"
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="https://..."
            />
          </div>
          {err && <div className="error-text">{err}</div>}
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={close}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={submit}>
              Create
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="field">
            <label>Invite link</label>
            <div className="invite-box">
              <span
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap"
                }}
              >
                {typeof window !== "undefined"
                  ? `${window.location.origin}/invite/${inviteCode}`
                  : `invite/${inviteCode}`}
              </span>
              <button className="icon-btn" onClick={copyLink} title="Copy link">
                {copied ? <Check size={18} /> : <Copy size={18} />}
              </button>
            </div>
          </div>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={close}>
              Close
            </button>
            <button className="btn btn-primary" onClick={copyLink}>
              Copy link
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
