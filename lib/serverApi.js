import { withStore } from "./store";
import { newId, inviteCode, newToken } from "./authCrypto";

const now = () => Date.now();

/* ----------------------------- SERVERS ----------------------------- */

export async function listServers(uid) {
  return withStore((store) =>
    Object.values(store.servers)
      .filter((s) => s.memberIds.includes(uid))
      .map(({ id, name, iconURL, ownerId, inviteCode, createdAt }) => ({
        id,
        name,
        iconURL,
        ownerId,
        inviteCode,
        createdAt
      }))
  );
}

export async function getServer(serverId) {
  return withStore((store) => store.servers[serverId] || null);
}

export async function createServer({ name, iconURL, ownerId, username }) {
  const id = newId();
  const code = inviteCode();
  const channelId = newId();
  await withStore((store) => {
    store.servers[id] = {
      id,
      name,
      iconURL: iconURL || "",
      ownerId,
      inviteCode: code,
      memberIds: [ownerId],
      createdAt: now(),
      members: {
        [ownerId]: { id: ownerId, username, role: "owner", joinedAt: now() }
      },
      channels: {
        [channelId]: { id: channelId, name: "general", type: "text", createdAt: now() }
      }
    };
  });
  return { serverId: id, inviteCode: code };
}

export async function updateServer(serverId, data, uid) {
  return withStore((store) => {
    const s = store.servers[serverId];
    if (!s || s.ownerId !== uid) throw new Error("Forbidden");
    if (typeof data.name === "string") s.name = data.name;
    if (typeof data.iconURL === "string") s.iconURL = data.iconURL;
    return { ok: true };
  });
}

export async function deleteServer(serverId, uid) {
  return withStore((store) => {
    const s = store.servers[serverId];
    if (!s || s.ownerId !== uid) throw new Error("Forbidden");
    delete store.servers[serverId];
    // clean up call signaling for this server
    Object.keys(store.signals).forEach((k) => {
      if (k.startsWith(serverId + "/")) delete store.signals[k];
    });
    return { ok: true };
  });
}

export async function joinServer(code, { uid, username }) {
  const ucode = (code || "").toUpperCase();
  return withStore((store) => {
    const server = Object.values(store.servers).find(
      (s) => s.inviteCode === ucode
    );
    if (!server) throw new Error("Invite code not found.");
    if (server.memberIds.includes(uid))
      throw new Error("You are already a member of this server.");
    server.memberIds.push(uid);
    server.members[uid] = {
      id: uid,
      username,
      role: "member",
      joinedAt: now()
    };
    return { serverId: server.id };
  });
}

// Resolve an invite code (or a full invite link) to server info.
export async function resolveInvite(rawCode) {
  const code = (rawCode || "").toString().trim().toUpperCase();
  return withStore((store) => {
    const server = Object.values(store.servers).find(
      (s) => (s.inviteCode || "").toUpperCase() === code
    );
    if (!server) throw new Error("Invite link is invalid or expired.");
    return { serverId: server.id, name: server.name, iconURL: server.iconURL };
  });
}

export async function leaveServer(serverId, uid) {
  return withStore((store) => {
    const s = store.servers[serverId];
    if (!s) return { ok: true };
    s.memberIds = s.memberIds.filter((m) => m !== uid);
    delete s.members[uid];
    return { ok: true };
  });
}

/* ----------------------------- MEMBERS ----------------------------- */

export async function listMembers(serverId) {
  const ONLINE_WINDOW = 2 * 60 * 1000; // 2 minutes
  return withStore((store) => {
    const s = store.servers[serverId];
    if (!s) return [];
    const nowTs = Date.now();
    return Object.values(s.members).map(({ id, role, joinedAt }) => {
      const u = store.users[id] || {};
      const lastSeen = u.lastSeen || 0;
      const online = nowTs - lastSeen < ONLINE_WINDOW;
      return {
        id,
        username: u.username || "Unknown",
        photoURL: u.photoURL || "",
        bio: u.bio || "",
        role,
        joinedAt,
        online
      };
    });
  });
}

/* ----------------------------- CHANNELS ----------------------------- */

export async function listChannels(serverId) {
  return withStore((store) => {
    const s = store.servers[serverId];
    if (!s) return [];
    return Object.values(s.channels).map(({ id, name, type, createdAt }) => ({
      id,
      name,
      type,
      createdAt
    }));
  });
}

export async function createChannel(serverId, { name, type }, uid) {
  const id = newId();
  await withStore((store) => {
    const s = store.servers[serverId];
    if (!s || s.ownerId !== uid) throw new Error("Forbidden");
    s.channels[id] = {
      id,
      name: (name || "channel").toLowerCase().replace(/\s+/g, "-"),
      type: type || "text",
      createdAt: now()
    };
    return { id };
  });
  return { channelId: id };
}

export async function deleteChannel(serverId, channelId, uid) {
  await withStore((store) => {
    const s = store.servers[serverId];
    if (!s || s.ownerId !== uid) throw new Error("Forbidden");
    delete s.channels[channelId];
  });
  return { ok: true };
}

/* ----------------------------- MESSAGES ----------------------------- */

export async function listMessages(serverId, channelId) {
  return withStore((store) => {
    const s = store.servers[serverId];
    if (!s || !s.channels[channelId]) return [];
    const msgs = s.channels[channelId].messages || {};
    return Object.values(msgs).map((m) => ({ ...m }));
  });
}

export async function sendMessage(serverId, channelId, { senderId, username, content }) {
  const id = newId();
  await withStore((store) => {
    const s = store.servers[serverId];
    if (!s || !s.channels[channelId]) throw new Error("Not found");
    if (!s.memberIds.includes(senderId)) throw new Error("Forbidden");
    if (!s.channels[channelId].messages) s.channels[channelId].messages = {};
    s.channels[channelId].messages[id] = {
      id,
      senderId,
      username,
      content,
      edited: false,
      createdAt: now()
    };
  });
  return { messageId: id };
}

export async function editMessage(serverId, channelId, messageId, content, uid) {
  await withStore((store) => {
    const s = store.servers[serverId];
    const msg = s?.channels[channelId]?.messages?.[messageId];
    if (!msg) throw new Error("Not found");
    if (msg.senderId !== uid) throw new Error("Forbidden");
    msg.content = content;
    msg.edited = true;
  });
  return { ok: true };
}

export async function deleteMessage(serverId, channelId, messageId, uid) {
  await withStore((store) => {
    const s = store.servers[serverId];
    const msg = s?.channels[channelId]?.messages?.[messageId];
    if (!msg) throw new Error("Not found");
    const isOwner = s.ownerId === uid;
    if (msg.senderId !== uid && !isOwner) throw new Error("Forbidden");
    delete s.channels[channelId].messages[messageId];
  });
  return { ok: true };
}

/* ----------------------------- FRIENDS ----------------------------- */

function dmKey(a, b) {
  return [a, b].sort().join(":");
}

// username -> uid lookup (case-insensitive)
function findUserByUsername(store, username) {
  const target = (username || "").trim().toLowerCase();
  return Object.values(store.users).find(
    (u) => (u.username || "").toLowerCase() === target
  );
}

export async function sendFriendRequest(uid, username, toUsername) {
  return withStore((store) => {
    const me = store.users[uid];
    if (!me) throw new Error("Not authenticated");
    const target = findUserByUsername(store, toUsername);
    if (!target) throw new Error("User not found.");
    if (target.uid === uid) throw new Error("You can't add yourself.");
    store.friends[uid] = store.friends[uid] || {};
    store.friends[target.uid] = store.friends[target.uid] || {};
    const existing = store.friends[uid][target.uid];
    if (existing) {
      if (existing.status === "accepted") throw new Error("Already friends.");
      throw new Error("Request already pending.");
    }
    store.friends[uid][target.uid] = { status: "outgoing", username: target.username };
    store.friends[target.uid][uid] = { status: "incoming", username: me.username };
    return { ok: true };
  });
}

export async function respondFriendRequest(uid, fromUid, accept) {
  return withStore((store) => {
    store.friends[uid] = store.friends[uid] || {};
    store.friends[fromUid] = store.friends[fromUid] || {};
    const rel = store.friends[uid][fromUid];
    if (!rel || rel.status !== "incoming")
      throw new Error("No incoming request.");
    if (accept) {
      const otherName = store.friends[uid][fromUid].username;
      const myName = store.users[uid]?.username;
      store.friends[uid][fromUid] = { status: "accepted", username: otherName };
      store.friends[fromUid][uid] = { status: "accepted", username: myName };
    } else {
      delete store.friends[uid][fromUid];
      delete store.friends[fromUid][uid];
    }
    return { ok: true };
  });
}

export async function listFriends(uid) {
  return withStore((store) => {
    store.friends[uid] = store.friends[uid] || {};
    const friends = [];
    const incoming = [];
    const outgoing = [];
    for (const [otherUid, rel] of Object.entries(store.friends[uid])) {
      if (rel.status === "accepted")
        friends.push({ uid: otherUid, username: rel.username });
      else if (rel.status === "incoming")
        incoming.push({ uid: otherUid, username: rel.username });
      else if (rel.status === "outgoing")
        outgoing.push({ uid: otherUid, username: rel.username });
    }
    return { friends, incoming, outgoing };
  });
}

export async function listDmMessages(uid, otherUid) {
  return withStore((store) => {
    const rel = store.friends[uid]?.[otherUid];
    if (!rel || rel.status !== "accepted") throw new Error("Not friends.");
    const key = dmKey(uid, otherUid);
    const room = store.dms[key] || { messages: {} };
    return Object.values(room.messages || {}).map((m) => ({ ...m }));
  });
}

export async function sendDm(uid, otherUid, { username, content }) {
  const id = newId();
  await withStore((store) => {
    const rel = store.friends[uid]?.[otherUid];
    if (!rel || rel.status !== "accepted") throw new Error("Not friends.");
    const key = dmKey(uid, otherUid);
    if (!store.dms[key]) store.dms[key] = { messages: {} };
    if (!store.dms[key].messages) store.dms[key].messages = {};
    store.dms[key].messages[id] = {
      id,
      senderId: uid,
      username,
      content,
      edited: false,
      createdAt: now()
    };
  });
  return { messageId: id };
}

/* ----------------------------- CALL SIGNALING ----------------------------- */

function callKey(serverId, channelId) {
  return `${serverId}/${channelId}`;
}

export async function callState(serverId, channelId, uid) {
  return withStore((store) => {
    const key = callKey(serverId, channelId);
    const room = store.signals[key] || { participants: {}, signals: [] };
    const participants = Object.values(room.participants).map((p) => ({ ...p }));
    // consume signals addressed to this user
    const mine = room.signals.filter((s) => s.to === uid);
    room.signals = room.signals.filter((s) => s.to !== uid);
    return { participants, signals: mine };
  });
}

export async function addSignal(serverId, channelId, { from, to, kind, payload }) {
  await withStore((store) => {
    const key = callKey(serverId, channelId);
    if (!store.signals[key])
      store.signals[key] = { participants: {}, signals: [] };
    store.signals[key].signals.push({ from, to, kind, payload, id: newId() });
  });
  return { ok: true };
}

export async function upsertParticipant(serverId, channelId, uid, data) {
  await withStore((store) => {
    const key = callKey(serverId, channelId);
    if (!store.signals[key])
      store.signals[key] = { participants: {}, signals: [] };
    store.signals[key].participants[uid] = { id: uid, ...data };
  });
  return { ok: true };
}

export async function removeParticipant(serverId, channelId, uid) {
  await withStore((store) => {
    const key = callKey(serverId, channelId);
    if (!store.signals[key]) return;
    delete store.signals[key].participants[uid];
    store.signals[key].signals = store.signals[key].signals.filter(
      (s) => s.from !== uid && s.to !== uid
    );
    if (
      Object.keys(store.signals[key].participants).length === 0 &&
      store.signals[key].signals.length === 0
    )
      delete store.signals[key];
  });
  return { ok: true };
}
