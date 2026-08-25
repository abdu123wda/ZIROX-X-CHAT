"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Volume2, PhoneOff, Mic, MicOff, Video, VideoOff, Monitor } from "lucide-react";
import Avatar from "./Avatar";
import { api } from "@/lib/api";

const ICE_CONFIG = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
};

function VideoTile({ stream, username, isLocal, hasVideo, level, muted, sharing }) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
    if (audioRef.current && stream) {
      audioRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className={`video-tile ${isLocal ? "local" : ""} ${sharing ? "sharing" : ""} ${level > 0.08 ? "speaking" : ""}`}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        style={{ display: hasVideo || sharing ? "block" : "none" }}
      />
      {stream && !hasVideo && !isLocal && (
        <audio ref={audioRef} autoPlay playsInline />
      )}
      {!hasVideo && (
        <div className="tile-avatar">
          <Avatar name={username || "?"} size={64} />
        </div>
      )}
      <div className="tile-name">
        {isLocal ? "You" : username || "User"}
        {sharing ? " · Screen" : ""}
        {muted && isLocal ? " (muted)" : ""}
      </div>
      {isLocal && level > 0.08 && (
        <div className="tile-level">
          <div className="level-bar" style={{ width: `${Math.min(100, level * 200)}%` }} />
        </div>
      )}
    </div>
  );
}

export default function VoicePanel({
  server,
  channel,
  members,
  currentUserId,
  profile,
  onLeave
}) {
  const [status, setStatus] = useState("connecting");
  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [peers, setPeers] = useState([]);
  const [level, setLevel] = useState(0);
  const [localStream, setLocalStream] = useState(null);

  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const pcRefs = useRef({});
  const pollRef = useRef(null);
  const pendingCandidates = useRef({});
  const rafRef = useRef(null);
  const audioCtxRef = useRef(null);
  const myUid = currentUserId;
  const channelId = channel?.id;
  const serverId = server?.id;

  const sendSignal = useCallback(
    async (to, signalKind, payload) => {
      try {
        await api.callSignal(serverId, channelId, {
          kind: "signal",
          to,
          signalKind,
          payload
        });
      } catch (e) {
        console.error("signal send failed", e);
      }
    },
    [serverId, channelId]
  );

  const createPC = useCallback(
    (peerUid, polite) => {
      const pc = new RTCPeerConnection(ICE_CONFIG);
      const state = { pc, polite, makingOffer: false, ignoreOffer: false };
      pcRefs.current[peerUid] = state;
      pc.onicecandidate = (e) => {
        if (e.candidate) sendSignal(peerUid, "candidate", e.candidate.toJSON());
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed") {
          pc.restartIce().catch(() => {});
        }
      };
      pc.ontrack = (e) => {
        const stream = e.streams[0] || new MediaStream([e.track]);
        setPeers((prev) => {
          const others = prev.filter((p) => p.uid !== peerUid);
          const ex = prev.find((p) => p.uid === peerUid);
          return [
            ...others,
            {
              uid: peerUid,
              username: ex?.username || peerUid,
              hasVideo: ex?.hasVideo || false,
              stream
            }
          ];
        });
      };
      pc.onnegotiationneeded = async () => {
        try {
          state.makingOffer = true;
          await pc.setLocalDescription();
          await sendSignal(peerUid, "description", pc.localDescription);
        } catch (err) {
          console.error(err);
        } finally {
          state.makingOffer = false;
        }
      };
      if (localStreamRef.current)
        localStreamRef.current
          .getTracks()
          .forEach((t) => pc.addTrack(t, localStreamRef.current));
      return pc;
    },
    [sendSignal]
  );

  const handleSignal = useCallback(
    async (msg) => {
      const { from, kind, payload } = msg;
      let state = pcRefs.current[from];
      if (!state) {
        const polite = myUid > from;
        createPC(from, polite);
        state = pcRefs.current[from];
      }
      const pc = state.pc;
      try {
        if (kind === "description") {
          const desc = payload;
          const collision =
            desc.type === "offer" &&
            (state.makingOffer || pc.signalingState !== "stable");
          state.ignoreOffer = !state.polite && collision;
          if (state.ignoreOffer) return;
          try {
            // Perfect negotiation: if we collide (both peers offered) the
            // polite peer must roll back its own offer before accepting the
            // other's, otherwise setRemoteDescription(offer) throws and the
            // connection never establishes.
            if (collision && state.polite) {
              await pc.setLocalDescription({ type: "rollback" });
            }
            await pc.setRemoteDescription(desc);
            const buffered = pendingCandidates.current[from] || [];
            for (const c of buffered) {
              try {
                await pc.addIceCandidate(c);
              } catch (e) {
                console.error(e);
              }
            }
            pendingCandidates.current[from] = [];
            if (desc.type === "offer") {
              await pc.setLocalDescription();
              await sendSignal(from, "description", pc.localDescription);
            }
          } catch (err) {
            console.error("setRemoteDescription failed", err);
          }
        } else if (kind === "candidate") {
          try {
            await pc.addIceCandidate(payload);
          } catch (err) {
            if (!state.ignoreOffer) {
              pendingCandidates.current[from] =
                pendingCandidates.current[from] || [];
              pendingCandidates.current[from].push(payload);
            }
          }
        }
      } catch (err) {
        console.error(err);
      }
    },
    [createPC, myUid, sendSignal]
  );

  useEffect(() => {
    let cancelled = false;
    async function join() {
      try {
        setStatus("connecting");
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        setLocalStream(stream);
        setStatus("connected");

        const AC = window.AudioContext || window.webkitAudioContext;
        const ctx = new AC();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const an = ctx.createAnalyser();
        an.fftSize = 256;
        src.connect(an);
        const data = new Uint8Array(an.frequencyBinCount);
        const tick = () => {
          an.getByteTimeDomainData(data);
          let peak = 0;
          for (let i = 0; i < data.length; i++) {
            const v = Math.abs(data[i] - 128) / 128;
            if (v > peak) peak = v;
          }
          setLevel(peak);
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();

        await api.callSignal(serverId, channelId, {
          kind: "join",
          hasVideo: false,
          sharing: false
        });

        const load = async () => {
          try {
            const { participants, signals } = await api.callState(
              serverId,
              channelId
            );
            participants.forEach((p) => {
              if (p.id === myUid) return;
              if (!pcRefs.current[p.id]) createPC(p.id, myUid > p.id);
              setPeers((prev) => {
                const ex = prev.find((x) => x.uid === p.id);
                if (ex)
                  return prev.map((x) =>
                    x.uid === p.id
                      ? {
                          ...x,
                          username: p.username,
                          hasVideo: p.hasVideo,
                          sharing: p.sharing
                        }
                      : x
                  );
                return [
                  ...prev,
                  {
                    uid: p.id,
                    username: p.username,
                    hasVideo: p.hasVideo,
                    sharing: p.sharing,
                    stream: null
                  }
                ];
              });
            });
            setPeers((prev) =>
              prev.filter(
                (x) => x.uid === myUid || participants.some((p) => p.id === x.uid)
              )
            );
            Object.keys(pcRefs.current).forEach((uid) => {
              if (
                uid !== myUid &&
                !participants.some((p) => p.id === uid)
              ) {
                pcRefs.current[uid].pc.close();
                delete pcRefs.current[uid];
              }
            });
            (signals || []).forEach((s) => handleSignal(s));
          } catch (e) {
            console.error(e);
          }
        };
        load();
        pollRef.current = setInterval(load, 1200);
      } catch (e) {
        console.error(e);
        setStatus("denied");
      }
    }
    join();
    return () => {
      cancelled = true;
      if (pollRef.current) clearInterval(pollRef.current);
      Object.values(pcRefs.current).forEach((s) => s.pc && s.pc.close());
      pcRefs.current = {};
      if (localStreamRef.current)
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      if (screenStreamRef.current)
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current) audioCtxRef.current.close();
      api
        .callSignal(serverId, channelId, { kind: "leave" })
        .catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMute = () => {
    const s = localStreamRef.current;
    if (!s) return;
    const next = !muted;
    s.getAudioTracks().forEach((t) => (t.enabled = !next));
    setMuted(next);
  };

  const toggleScreen = async () => {
    try {
      if (!sharing) {
        const ds = await navigator.mediaDevices.getDisplayMedia({
          video: true
        });
        const vt = ds.getVideoTracks()[0];
        screenStreamRef.current = ds;
        if (localStreamRef.current) localStreamRef.current.addTrack(vt);
        Object.values(pcRefs.current).forEach((s) =>
          s.pc.addTrack(vt, localStreamRef.current)
        );
        setSharing(true);
        api
          .callSignal(serverId, channelId, {
            kind: "join",
            hasVideo: cameraOn,
            sharing: true
          })
          .catch(() => {});
      } else {
        const ds = screenStreamRef.current;
        if (ds) {
          ds.getVideoTracks().forEach((t) => {
            if (localStreamRef.current) localStreamRef.current.removeTrack(t);
            t.stop();
            Object.values(pcRefs.current).forEach((s) => {
              const sender = s.pc.getSenders().find((se) => se.track === t);
              if (sender) s.pc.removeTrack(sender);
            });
          });
          screenStreamRef.current = null;
        }
        setSharing(false);
        api
          .callSignal(serverId, channelId, {
            kind: "join",
            hasVideo: cameraOn,
            sharing: false
          })
          .catch(() => {});
      }
    } catch (e) {
      console.error(e);
    }
  };

  const toggleCamera = async () => {
    try {
      if (!cameraOn) {
        const v = await navigator.mediaDevices.getUserMedia({ video: true });
        const vt = v.getVideoTracks()[0];
        localStreamRef.current.addTrack(vt);
        Object.values(pcRefs.current).forEach((s) =>
          s.pc.addTrack(vt, localStreamRef.current)
        );
        setCameraOn(true);
        api
          .callSignal(serverId, channelId, { kind: "join", hasVideo: true })
          .catch(() => {});
      } else {
        const vt = localStreamRef.current.getVideoTracks()[0];
        if (vt) {
          localStreamRef.current.removeTrack(vt);
          vt.stop();
          Object.values(pcRefs.current).forEach((s) => {
            const sender = s.pc.getSenders().find((se) => se.track === vt);
            if (sender) s.pc.removeTrack(sender);
          });
        }
        setCameraOn(false);
        api
          .callSignal(serverId, channelId, { kind: "join", hasVideo: false })
          .catch(() => {});
      }
    } catch (e) {
      console.error(e);
    }
  };

  const tiles = [
    {
      uid: myUid,
      username: profile?.username || "You",
      hasVideo: cameraOn || sharing,
      sharing,
      stream: localStream,
      isLocal: true
    },
    ...peers.map((p) => ({ ...p, isLocal: false }))
  ];

  return (
    <div className="voice-panel">
      <div className="voice-header">
        <div className="voice-title">
          <Volume2 size={18} />
          <span>{channel?.name || "Voice"}</span>
          <span className={`voice-status status-${status}`}>
            {status === "connecting"
              ? "Connecting…"
              : status === "denied"
              ? "Mic blocked"
              : `${tiles.length} connected`}
          </span>
        </div>
        <button className="leave-btn" onClick={onLeave} aria-label="Leave voice">
          <PhoneOff size={16} /> Leave
        </button>
      </div>

      <div className="video-grid">
        {tiles.map((t) => (
          <VideoTile
            key={t.uid}
            stream={t.stream}
            username={t.username}
            isLocal={t.isLocal}
            hasVideo={t.hasVideo}
            level={t.isLocal ? level : 0}
            muted={muted}
            sharing={t.sharing}
          />
        ))}
      </div>

      <div className="voice-controls">
        <button
          className={`vc-btn ${muted ? "off" : ""}`}
          onClick={toggleMute}
          disabled={status === "denied"}
        >
          {muted ? <MicOff size={20} /> : <Mic size={20} />}
          {muted ? "Unmute" : "Mute"}
        </button>
        <button
          className={`vc-btn ${cameraOn ? "on" : ""}`}
          onClick={toggleCamera}
        >
          {cameraOn ? <Video size={20} /> : <VideoOff size={20} />}
          {cameraOn ? "Camera On" : "Camera Off"}
        </button>
        <button
          className={`vc-btn screen-share ${sharing ? "on" : ""}`}
          onClick={toggleScreen}
        >
          <Monitor size={20} />
          {sharing ? "Stop Share" : "Share Screen"}
        </button>
      </div>
    </div>
  );
}
