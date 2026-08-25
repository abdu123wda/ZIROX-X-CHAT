"use client";

import { useState } from "react";
import { Link2 } from "lucide-react";
import Modal from "./Modal";

export default function JoinServerModal({ open, onClose, onJoin }) {
  const [value, setValue] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!value.trim()) {
      setErr("Paste an invite link or code");
      return;
    }
    setLoading(true);
    setErr("");
    try {
      await onJoin(value.trim());
      setValue("");
      onClose();
    } catch (e) {
      setErr(e.message || "Could not join server.");
    } finally {
      setLoading(false);
    }
  };

  const close = () => {
    setValue("");
    setErr("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Join a server"
      subtitle="Paste an invite link or code shared by a friend."
    >
      <div className="field">
        <label>Invite link or code</label>
        <input
          className="input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="https://…/invite/AB12CD  or  AB12CD"
          style={{ letterSpacing: "0.04em" }}
        />
      </div>
      {err && <div className="error-text">{err}</div>}
      <div className="modal-actions">
        <button className="btn btn-ghost" onClick={close}>
          Cancel
        </button>
        <button className="btn btn-accent" onClick={submit} disabled={loading}>
          {loading ? <span className="spinner" /> : <Link2 size={16} />} Join
        </button>
      </div>
    </Modal>
  );
}
