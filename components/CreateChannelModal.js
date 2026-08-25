"use client";

import { useState } from "react";
import { Hash, Volume2 } from "lucide-react";
import Modal from "./Modal";

export default function CreateChannelModal({
  open,
  onClose,
  type = "text",
  onCreate
}) {
  const [name, setName] = useState("");
  const [channelType, setChannelType] = useState(type);
  const [err, setErr] = useState("");

  const submit = () => {
    if (!name.trim()) {
      setErr("Channel name is required");
      return;
    }
    onCreate(name.trim(), channelType);
    setName("");
    setErr("");
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Create a ${channelType} channel`}
      subtitle={
        channelType === "voice"
          ? "Voice channels let members talk using their microphone."
          : "Text channels are where your members talk."
      }
    >
      <div className="field">
        <label>Channel type</label>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            className={`btn ${channelType === "text" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setChannelType("text")}
            style={{ flex: 1 }}
          >
            <Hash size={16} /> Text
          </button>
          <button
            type="button"
            className={`btn ${channelType === "voice" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setChannelType("voice")}
            style={{ flex: 1 }}
          >
            <Volume2 size={16} /> Voice
          </button>
        </div>
      </div>

      <div className="field">
        <label>Channel name</label>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={channelType === "voice" ? "e.g. General Voice" : "e.g. general"}
        />
      </div>
      {err && <div className="error-text">{err}</div>}
      <div className="modal-actions">
        <button className="btn btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={submit}>
          Create
        </button>
      </div>
    </Modal>
  );
}
