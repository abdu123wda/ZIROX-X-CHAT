import { getDb } from "./mongo";
import { newId, inviteCode } from "./authCrypto";

/* ----------------------------- SERVERS ----------------------------- */

export async function listServers(uid) {
  const db = await getDb();
  const servers = await db
    .collection("servers")
    .find({ memberIds: uid })
    .toArray();
  return servers.map(normalizeServer);
}

export async function createServer({ name, iconURL, ownerId, username }) {
  const db = await getDb();
  const id = newId();
  const code = inviteCode();
  const server = {
    _id: id,
    name,
    iconURL: iconURL || "",
    ownerId,
    inviteCode: code,
    memberIds: [ownerId],
    members: [
      { id: ownerId, username, role: "owner", joinedAt: Date.now() }
    ],
    channels: [
      { id: newId(), name: "general", type: "text", createdAt: Date.now() }
    ],
    createdAt: Date.now()
  };
  await db.collection("servers").insertOne(server);
  return { serverId: id, inviteCode: code };
}

export async function getServer(serverId) {
  const db = await getDb();
  const server = await db.collection("servers").findOne({ _id: serverId });
  return server ? normalizeServer(server) : null;
}

export async function updateServer(serverId, { name, iconURL }) {
  const db = await getDb();
  const set = {};
  if (typeof name === "string") set.name = name;
  if (typeof iconURL === "string") set.iconURL = iconURL;
  await db.collection("servers").updateOne({ _id: serverId }, { $set: set });
  return { ok: true };
}

export async function deleteServer(serverId) {
  const db = await getDb();
  await db.collection("servers").deleteOne({ _id: serverId });
  await db.collection("messages").deleteMany({ serverId });
  await db.collection("calls").deleteMany({ _id: { $regex: `^${serverId}/` } });
  return { ok: true };
}

export async function joinServer(code, { uid, username }) {
  const db = await getDb();
  const server = await db
    .collection("servers")
    .findOne({ inviteCode: code.toUpperCase() });
  if (!server) throw new Error("Invite code not found. Double-check the code.");
  if (server.memberIds && server.memberIds.includes(uid)) {
    throw new Error("You are already a member of this server.");
  }
  await db.collection("servers").updateOne(
    { _id: server._id },
    {
      $push: {
        memberIds: uid,
        members: { id: uid, username, role: "member", joinedAt: Date.now() }
      }
    }
  );
  return { serverId: server._id };
}

export async function leaveServer(serverId, uid) {
  const db = await getDb();
  await db.collection("servers").updateOne(
    { _id: serverId },
    {
      $pull: {
        memberIds: uid,
        members: { id: uid }
      }
    }
  );
  return { ok: true };
}

export async function resolveInvite(code) {
  const db = await getDb();
  const server = await db
    .collection("servers")
    .findOne({ inviteCode: code.toUpperCase() });
  if (!server) return null;
  return {
    serverId: server._id,
    name: server.name,
    iconURL: server.iconURL || "",
    inviteCode: server.inviteCode,
    memberCount: (server.memberIds || []).length
  };
}

/* ----------------------------- MEMBERS ----------------------------- */

export async function listMembers(serverId) {
  const db = await getDb();
  const server = await db.collection("servers").findOne({ _id: serverId });
  if (!server) return [];
  const members = server.members || [];
  const result = [];
  for (const m of members) {
    const user = await db.collection("users").findOne({ _id: m.id });
    const lastSeen = user?.lastSeen || 0;
    result.push({
      id: m.id,
      username: m.username,
      role: m.role,
      joinedAt: m.joinedAt,
      photoURL: user?.photoURL || "",
      online: Date.now() - lastSeen < 2 * 60 * 1000
    });
  }
  return result;
}

/* ----------------------------- CHANNELS ----------------------------- */

export async function listChannels(serverId) {
  const db = await getDb();
  const server = await db.collection("servers").findOne({ _id: serverId });
  if (!server) return [];
  const channels = (server.channels || []).slice().sort(
    (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
  );
  return channels;
}

export async function createChannel(serverId, { name, type = "text" }) {
  const db = await getDb();
  const channel = {
    id: newId(),
    name: String(name || "").toLowerCase().replace(/\s+/g, "-"),
    type,
    createdAt: Date.now()
  };
  await db
    .collection("servers")
    .updateOne({ _id: serverId }, { $push: { channels: channel } });
  return { channelId: channel.id };
}

export async function deleteChannel(serverId, channelId) {
  const db = await getDb();
  await db
    .collection("servers")
    .updateOne({ _id: serverId }, { $pull: { channels: { id: channelId } } });
  await db.collection("messages").deleteMany({ serverId, channelId });
  return { ok: true };
}

/* ----------------------------- MESSAGES ----------------------------- */

export async function listMessages(serverId, channelId, opts = {}) {
  const db = await getDb();
  const query = { serverId, channelId };
  const limit = opts.limit || 200;
  const messages = await db
    .collection("messages")
    .find(query)
    .sort({ createdAt: 1 })
    .limit(limit)
    .toArray();
  return messages.map((m) => ({
    id: m._id,
    senderId: m.senderId,
    username: m.username,
    content: m.content,
    edited: !!m.edited,
    createdAt: m.createdAt
  }));
}

export async function sendMessage(
  serverId,
  channelId,
  { senderId, username, content }
) {
  const db = await getDb();
  const msg = {
    _id: newId(),
    serverId,
    channelId,
    senderId,
    username,
    content,
    edited: false,
    createdAt: Date.now()
  };
  await db.collection("messages").insertOne(msg);
  return {
    messageId: msg._id,
    id: msg._id,
    senderId,
    username,
    content,
    edited: false,
    createdAt: msg.createdAt
  };
}

export async function editMessage(serverId, channelId, messageId, content) {
  const db = await getDb();
  await db
    .collection("messages")
    .updateOne(
      { _id: messageId, serverId, channelId },
      { $set: { content, edited: true } }
    );
  return { ok: true };
}

export async function deleteMessage(serverId, channelId, messageId) {
  const db = await getDb();
  await db
    .collection("messages")
    .deleteOne({ _id: messageId, serverId, channelId });
  return { ok: true };
}

/* ----------------------------- FRIENDS ----------------------------- */

export async function listFriends(uid) {
  const db = await getDb();
  const docs = await db.collection("friends").find({ uid }).toArray();
  const result = [];
  for (const f of docs) {
    const user = await db.collection("users").findOne({ _id: f.friendUid });
    const lastSeen = user?.lastSeen || 0;
    result.push({
      uid: f.friendUid,
      username: f.username,
      photoURL: user?.photoURL || "",
      status: f.status,
      online: Date.now() - lastSeen < 2 * 60 * 1000
    });
  }
  return result;
}

export async function sendFriendRequest(uid, username, toUsername) {
  const db = await getDb();
  if (!toUsername || typeof toUsername !== "string")
    throw new Error("Friend username required.");
  const them = await db.collection("users").findOne({ username: toUsername.trim() });
  if (!them) throw new Error("User not found.");
  if (them._id === uid) throw new Error("You can't add yourself.");
  const friendUid = them._id;
  const existing = await db.collection("friends").findOne({
    uid,
    friendUid
  });
  if (existing) {
    throw new Error(
      existing.status === "friends"
        ? "Already friends."
        : "Friend request already pending."
    );
  }
  const me = await db.collection("users").findOne({ _id: uid });
  if (!me) throw new Error("User not found.");
  await db.collection("friends").insertOne({
    _id: `${uid}:${friendUid}`,
    uid,
    friendUid,
    username: them.username,
    status: "pending_out",
    createdAt: Date.now()
  });
  await db.collection("friends").insertOne({
    _id: `${friendUid}:${uid}`,
    uid: friendUid,
    friendUid: uid,
    username: me.username,
    status: "pending_in",
    createdAt: Date.now()
  });
  return { ok: true };
}

export async function respondFriendRequest(uid, friendUid, accept) {
  const db = await getDb();
  if (accept) {
    await db
      .collection("friends")
      .updateOne({ uid, friendUid }, { $set: { status: "friends" } });
    await db
      .collection("friends")
      .updateOne({ uid: friendUid, friendUid: uid }, { $set: { status: "friends" } });
    return { ok: true };
  }
  await db.collection("friends").deleteOne({ uid, friendUid });
  await db.collection("friends").deleteOne({ uid: friendUid, friendUid: uid });
  return { ok: true };
}

/* ----------------------------- DMS ----------------------------- */

export async function listDmMessages(key) {
  const db = await getDb();
  const docs = await db
    .collection("dms")
    .find({ key })
    .sort({ createdAt: 1 })
    .toArray();
  return docs.map((m) => ({
    id: m._id,
    senderId: m.senderId,
    username: m.username,
    content: m.content,
    edited: !!m.edited,
    createdAt: m.createdAt
  }));
}

export async function sendDm(key, { senderId, username, content }) {
  const db = await getDb();
  const msg = {
    _id: newId(),
    key,
    senderId,
    username,
    content,
    edited: false,
    createdAt: Date.now()
  };
  await db.collection("dms").insertOne(msg);
  return {
    id: msg._id,
    senderId,
    username,
    content,
    edited: false,
    createdAt: msg.createdAt
  };
}

export async function editDm(key, messageId, content) {
  const db = await getDb();
  await db
    .collection("dms")
    .updateOne({ _id: messageId, key }, { $set: { content, edited: true } });
  return { ok: true };
}

export async function deleteDm(key, messageId) {
  const db = await getDb();
  await db.collection("dms").deleteOne({ _id: messageId, key });
  return { ok: true };
}

/* ----------------------------- CALL SIGNALING ----------------------------- */

export async function callState(serverId, channelId, uid) {
  const db = await getDb();
  const key = `${serverId}/${channelId}`;
  const room = await db.collection("calls").findOne({ _id: key });
  if (!room) return { participants: {}, mine: [] };
  const mine = (room.signals || []).filter((s) => s.to === uid);
  await db
    .collection("calls")
    .updateOne({ _id: key }, { $pull: { signals: { to: uid } } });
  return { participants: room.participants || {}, mine };
}

export async function addSignal(serverId, channelId, signal) {
  const db = await getDb();
  const key = `${serverId}/${channelId}`;
  await db.collection("calls").updateOne(
    { _id: key },
    {
      $push: {
        signals: {
          id: newId(),
          from: signal.from,
          to: signal.to,
          kind: signal.kind,
          payload: signal.payload
        }
      }
    },
    { upsert: true }
  );
  return { ok: true };
}

export async function upsertParticipant(serverId, channelId, uid, data) {
  const db = await getDb();
  const key = `${serverId}/${channelId}`;
  await db.collection("calls").updateOne(
    { _id: key },
    { $set: { [`participants.${uid}`]: { id: uid, ...data } } },
    { upsert: true }
  );
  return { ok: true };
}

export async function removeParticipant(serverId, channelId, uid) {
  const db = await getDb();
  const key = `${serverId}/${channelId}`;
  await db.collection("calls").updateOne(
    { _id: key },
    {
      $unset: { [`participants.${uid}`]: "" },
      $pull: { signals: { $or: [{ from: uid }, { to: uid }] } }
    }
  );
  const room = await db.collection("calls").findOne({ _id: key });
  if (room && (!room.participants || Object.keys(room.participants).length === 0)) {
    await db.collection("calls").deleteOne({ _id: key });
  }
  return { ok: true };
}

/* ----------------------------- HELPERS ----------------------------- */

function normalizeServer(s) {
  const channels = (s.channels || [])
    .slice()
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  return {
    id: s._id,
    name: s.name,
    iconURL: s.iconURL || "",
    ownerId: s.ownerId,
    inviteCode: s.inviteCode,
    memberIds: s.memberIds || [],
    members: s.members || [],
    channels,
    createdAt: s.createdAt
  };
}
