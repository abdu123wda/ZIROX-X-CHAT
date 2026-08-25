"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import ServerRail from "@/components/ServerRail";
import ChannelRail from "@/components/ChannelRail";
import ChatArea from "@/components/ChatArea";
import MemberRail from "@/components/MemberRail";
import VoicePanel from "@/components/VoicePanel";
import FriendsView from "@/components/FriendsView";
import Modal from "@/components/Modal";
import CreateServerModal from "@/components/CreateServerModal";
import JoinServerModal from "@/components/JoinServerModal";
import CreateChannelModal from "@/components/CreateChannelModal";
import SettingsModal from "@/components/SettingsModal";
import ServerSettingsModal from "@/components/ServerSettingsModal";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import { LogOut, Plus, Compass, MessageCircle } from "lucide-react";

export default function Home() {
  const { user, profile, loading, logout, updateProfileFields } = useAuth();
  const { theme } = useTheme();
  const router = useRouter();

  const [servers, setServers] = useState([]);
  const [view, setView] = useState("servers"); // servers | friends
  const [activeServerId, setActiveServerId] = useState(null);
  const [channels, setChannels] = useState([]);
  const [members, setMembers] = useState([]);
  const [activeChannelId, setActiveChannelId] = useState(null);
  const [activeVoiceChannelId, setActiveVoiceChannelId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [pendingChannelType, setPendingChannelType] = useState(null);

  const [modal, setModal] = useState(null); // createServer | joinServer | settings | serverSettings | createChannel
  const [mobile, setMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const check = () => {
        const isM = window.innerWidth < 900;
        setMobile(isM);
        setSidebarOpen(!isM);
      };
      check();
      window.addEventListener("resize", check);
      return () => window.removeEventListener("resize", check);
    }
  }, []);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  // Presence heartbeat so the user shows as "online" in member lists
  useEffect(() => {
    if (!user) return;
    api.touch();
    const id = setInterval(() => api.touch(), 30000);
    return () => clearInterval(id);
  }, [user]);

  // Poll servers
  useEffect(() => {
    if (!user) return;
    let active = true;
    const load = async () => {
      try {
        const list = await api.listServers();
        if (!active) return;
        setServers(list);
        setActiveServerId((prev) => {
          if (prev && list.some((s) => s.id === prev)) return prev;
          return list[0]?.id || null;
        });
      } catch (e) {}
    };
    load();
    const id = setInterval(load, 2500);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [user]);

  // Poll channels + members for active server
  useEffect(() => {
    if (!activeServerId) {
      setChannels([]);
      setMembers([]);
      setActiveChannelId(null);
      setActiveVoiceChannelId(null);
      return;
    }
    let active = true;
    const load = async () => {
      try {
        const [chs, mem] = await Promise.all([
          api.listChannels(activeServerId),
          api.listMembers(activeServerId)
        ]);
        if (!active) return;
        setChannels(chs);
        setMembers(mem);
        setActiveChannelId((prev) => {
          if (prev && chs.some((c) => c.id === prev && c.type !== "voice"))
            return prev;
          return chs.find((c) => c.type !== "voice")?.id || null;
        });
      } catch (e) {}
    };
    load();
    const id = setInterval(load, 2500);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [activeServerId]);

  // Poll messages for active text channel
  useEffect(() => {
    if (!activeServerId || !activeChannelId) {
      setMessages([]);
      return;
    }
    let active = true;
    const load = async () => {
      try {
        const msgs = await api.listMessages(activeServerId, activeChannelId);
        if (!active) return;
        setMessages(msgs);
      } catch (e) {}
    };
    load();
    const id = setInterval(load, 1500);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [activeServerId, activeChannelId]);

  const handleCreateServer = async (name, iconURL) => {
    const res = await api.createServer(name, iconURL);
    setView("servers");
    setActiveServerId(res.serverId);
    return res;
  };

  const handleJoinServer = async (codeOrLink) => {
    const { serverId } = await api.joinServer(codeOrLink);
    setView("servers");
    setActiveServerId(serverId);
  };

  const handleCreateChannel = async (name, type) => {
    await api.createChannel(activeServerId, name, type);
    setPendingChannelType(null);
    setModal(null);
  };

  const handleDeleteChannel = async (channelId) => {
    await api.deleteChannel(activeServerId, channelId);
    if (activeChannelId === channelId) setActiveChannelId(null);
    if (activeVoiceChannelId === channelId) setActiveVoiceChannelId(null);
  };

  const handleSelectServer = (id) => {
    setView("servers");
    setActiveServerId(id);
  };

  const handleSelectChannel = (channel) => {
    setView("servers");
    if (mobile) setSidebarOpen(false);
    if (channel.type === "voice") {
      setActiveVoiceChannelId(channel.id);
      setActiveChannelId(null);
    } else {
      setActiveChannelId(channel.id);
      setActiveVoiceChannelId(null);
    }
  };

  const handleSend = async (content) => {
    if (!activeChannelId) return;
    await api.sendMessage(activeServerId, activeChannelId, content);
  };

  const handleEdit = async (messageId, content) => {
    await api.editMessage(activeServerId, activeChannelId, messageId, content);
  };

  const handleDelete = async (messageId) => {
    await api.deleteMessage(activeServerId, activeChannelId, messageId);
  };

  const handleLeaveServer = async () => {
    await api.leaveServer(activeServerId);
    setActiveServerId(null);
    setModal(null);
  };

  const handleDeleteServer = async () => {
    await api.deleteServer(activeServerId);
    setActiveServerId(null);
    setModal(null);
  };

  const handleUpdateServer = async (data) => {
    await api.updateServer(activeServerId, data);
    setModal(null);
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  const activeServer = servers.find((s) => s.id === activeServerId) || null;
  const activeVoiceChannel =
    channels.find((c) => c.id === activeVoiceChannelId) || null;
  const showMain =
    channels.length > 0 && (activeChannelId || activeVoiceChannelId);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" aria-label="Loading" />
        <p>Loading Zirox…</p>
      </div>
    );
  }

  return (
    <div className={`app-shell theme-${theme}`}>
      <div className={`rails ${mobile && !sidebarOpen ? "closed" : ""}`}>
        <ServerRail
          servers={servers}
          activeServerId={activeServerId}
          view={view}
          onSelect={handleSelectServer}
          onHome={() => {
            setView("servers");
            setActiveServerId(null);
          }}
          onFriends={() => setView("friends")}
          onCreate={() => setModal("createServer")}
          onJoin={() => setModal("joinServer")}
        />
        {view === "servers" && (
          <ChannelRail
            server={activeServer}
            channels={channels}
            activeChannelId={activeChannelId}
            activeVoiceChannelId={activeVoiceChannelId}
            onSelect={handleSelectChannel}
            onCreateText={() => {
              setPendingChannelType("text");
              setModal("createChannel");
            }}
            onCreateVoice={() => {
              setPendingChannelType("voice");
              setModal("createChannel");
            }}
            onDeleteChannel={handleDeleteChannel}
            isOwner={activeServer?.ownerId === user?.uid}
            onOpenServerSettings={() => setModal("serverSettings")}
            onOpenSettings={() => setModal("settings")}
            profile={profile}
          />
        )}
      </div>

      {mobile && sidebarOpen && view === "servers" && (
        <div className="rail-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      <div className={`main-area ${mobile ? "mobile" : ""}`}>
        <header className="topbar">
          {mobile && view === "servers" && (
            <button
              className="icon-btn"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle menu"
            >
              ☰
            </button>
          )}
          <div className="topbar-logo">
            <Logo size={20} />
          </div>
          <div className="brand-mini">
            {view === "friends"
              ? "Friends"
              : activeServer?.name || "Zirox"}
          </div>
          <div className="spacer" />
          <button
            className="icon-btn"
            onClick={() => setView("friends")}
            aria-label="Friends"
            title="Friends"
          >
            <span style={{ fontSize: 18 }}>👥</span>
          </button>
          <ThemeToggle />
          <button
            className="icon-btn"
            onClick={handleLogout}
            aria-label="Log out"
          >
            <LogOut size={18} />
          </button>
        </header>

        {view === "friends" ? (
          <FriendsView currentUserId={user?.uid} />
        ) : showMain ? (
          <div className="content-split">
            {activeVoiceChannelId && activeVoiceChannel ? (
              <VoicePanel
                server={activeServer}
                channel={activeVoiceChannel}
                members={members}
                currentUserId={user?.uid}
                profile={profile}
                onLeave={() => setActiveVoiceChannelId(null)}
              />
            ) : (
              <ChatArea
                server={activeServer}
                channel={
                  channels.find((c) => c.id === activeChannelId) || null
                }
                messages={messages}
                currentUserId={user?.uid}
                currentUserName={profile?.username}
                onSend={handleSend}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            )}
            {!mobile && (
              <MemberRail server={activeServer} members={members} />
            )}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-hero">
              <Logo size={56} />
              <h1>Welcome to Zirox</h1>
              <p>
                {servers.length === 0
                  ? "You have no servers yet. Create one or join with an invite link."
                  : "Select a channel to start chatting, or join a voice channel."}
              </p>
            </div>
            <div className="empty-options">
              <button
                className="empty-option create"
                onClick={() => setModal("createServer")}
              >
                <span className="empty-option-icon">
                  <Plus size={22} />
                </span>
                <span className="empty-option-text">
                  <strong>Create a Server</strong>
                  <span>Start a community and invite your friends</span>
                </span>
              </button>
              <button
                className="empty-option join"
                onClick={() => setModal("joinServer")}
              >
                <span className="empty-option-icon">
                  <Compass size={22} />
                </span>
                <span className="empty-option-text">
                  <strong>Join a Server</strong>
                  <span>Use an invite link or a code</span>
                </span>
              </button>
              {servers.length > 0 && (
                <button
                  className="empty-option open"
                  onClick={() => setActiveServerId(servers[0].id)}
                >
                  <span className="empty-option-icon">
                    <MessageCircle size={22} />
                  </span>
                  <span className="empty-option-text">
                    <strong>Open {servers[0].name}</strong>
                    <span>Jump back into your server</span>
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <button
        className="settings-fab"
        onClick={() => setModal("settings")}
        aria-label="User settings"
      >
        ⚙
      </button>

      <AnimatePresence>
        {modal === "createServer" && (
          <CreateServerModal
            open={modal === "createServer"}
            onClose={() => setModal(null)}
            onCreate={handleCreateServer}
          />
        )}
        {modal === "joinServer" && (
          <JoinServerModal
            open={modal === "joinServer"}
            onClose={() => setModal(null)}
            onJoin={handleJoinServer}
          />
        )}
        {modal === "createChannel" && pendingChannelType && (
          <CreateChannelModal
            open={modal === "createChannel"}
            type={pendingChannelType}
            onClose={() => {
              setModal(null);
              setPendingChannelType(null);
            }}
            onCreate={handleCreateChannel}
          />
        )}
        {modal === "settings" && (
          <SettingsModal
            open={modal === "settings"}
            onClose={() => setModal(null)}
            onSave={updateProfileFields}
            profile={profile}
          />
        )}
        {modal === "serverSettings" && activeServer && (
          <ServerSettingsModal
            open={modal === "serverSettings"}
            onClose={() => setModal(null)}
            onSave={handleUpdateServer}
            onLeave={handleLeaveServer}
            onDelete={handleDeleteServer}
            server={activeServer}
            isOwner={activeServer.ownerId === user?.uid}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
