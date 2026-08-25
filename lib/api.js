// Client-side API helpers (JSON file backend via Next.js API routes).
// Cookies (session) are sent automatically with credentials: "include".

async function req(path, method = "GET", body) {
  const res = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: "include",
    cache: "no-store"
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const api = {
  me: () => req("/api/auth/me"),

  register: (email, password, username) =>
    req("/api/auth/register", "POST", { email, password, username }),
  login: (identifier, password) =>
    req("/api/auth/login", "POST", { identifier, password }),
  logout: () => req("/api/auth/logout", "POST"),

  listServers: async () => (await req("/api/servers")).servers,
  createServer: (name, iconURL) =>
    req("/api/servers", "POST", { name, iconURL }),
  getServer: async (serverId) => (await req(`/api/servers/${serverId}`)).server,
  updateServer: (serverId, data) =>
    req(`/api/servers/${serverId}`, "PATCH", data),
  deleteServer: (serverId) => req(`/api/servers/${serverId}`, "DELETE"),
  joinServer: (codeOrLink) =>
    req("/api/servers/join", "POST", { inviteLink: codeOrLink }),
  resolveInvite: (code) =>
    req(`/api/servers/invite/${encodeURIComponent(code)}`),
  leaveServer: (serverId) => req(`/api/servers/${serverId}/leave`, "POST"),

  listMembers: async (serverId) =>
    (await req(`/api/servers/${serverId}/members`)).members,
  listChannels: async (serverId) =>
    (await req(`/api/servers/${serverId}/channels`)).channels,

  createChannel: (serverId, name, type) =>
    req(`/api/servers/${serverId}/channels`, "POST", { name, type }),
  deleteChannel: (serverId, channelId) =>
    req(`/api/servers/${serverId}/channels/${channelId}`, "DELETE"),

  listMessages: async (serverId, channelId) =>
    (await req(`/api/servers/${serverId}/channels/${channelId}/messages`))
      .messages,
  sendMessage: (serverId, channelId, content) =>
    req(`/api/servers/${serverId}/channels/${channelId}/messages`, "POST", {
      content
    }),
  editMessage: (serverId, channelId, messageId, content) =>
    req(
      `/api/servers/${serverId}/channels/${channelId}/messages/${messageId}`,
      "PATCH",
      { content }
    ),
  deleteMessage: (serverServerId, channelId, messageId) =>
    req(
      `/api/servers/${serverServerId}/channels/${channelId}/messages/${messageId}`,
      "DELETE"
    ),

  // WebRTC signaling over JSON (polling)
  callState: (serverId, channelId) =>
    req(`/api/call/${serverId}/${channelId}`),
  callSignal: (serverId, channelId, body) =>
    req(`/api/call/${serverId}/${channelId}`, "POST", body),

  // Friends + DMs
  listFriends: async () => {
    const d = await req("/api/friends");
    return { friends: d.friends, incoming: d.incoming, outgoing: d.outgoing };
  },
  sendFriendRequest: (toUsername) =>
    req("/api/friends", "POST", { toUsername }),
  respondFriend: (friendUid, action) =>
    req(`/api/friends/${friendUid}`, "POST", { action }),
  listDmMessages: async (friendUid) =>
    (await req(`/api/friends/${friendUid}/messages`)).messages,
  sendDm: (friendUid, content) =>
    req(`/api/friends/${friendUid}/messages`, "POST", { content }),

  // Presence heartbeat (keeps the user "online" in member lists)
  touch: () =>
    fetch("/api/auth/heartbeat", {
      method: "POST",
      credentials: "include"
    }).catch(() => {}),

  // Upload a profile picture; returns the public URL
  uploadAvatar: async (file) => {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/user/avatar", {
      method: "POST",
      body: form,
      credentials: "include"
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Upload failed");
    return data.url;
  }
};
