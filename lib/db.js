import {
  collection,
  doc,
  setDoc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
  writeBatch
} from "firebase/firestore";
import { db } from "./firebase";

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateInviteCode(len = 6) {
  let code = "";
  for (let i = 0; i < len; i++) {
    code += INVITE_ALPHABET[Math.floor(Math.random() * INVITE_ALPHABET.length)];
  }
  return code;
}

/* ----------------------------- USERS ----------------------------- */

export async function createUserProfile(uid, { username, email, photoURL = "" }) {
  await setDoc(doc(db, "users", uid), {
    username,
    email,
    photoURL,
    status: "online",
    createdAt: serverTimestamp()
  });
}

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

export async function updateUserProfile(uid, data) {
  await updateDoc(doc(db, "users", uid), data);
}

/* ----------------------------- SERVERS ----------------------------- */

export function listenUserServers(uid, callback) {
  // NOTE: array-contains + orderBy would require a composite index, so we
  // keep it simple (server order is by creation id, which is fine for MVP).
  const q = query(
    collection(db, "servers"),
    where("memberIds", "array-contains", uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const servers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(servers);
    },
    (err) => console.error("[nb] listener error (servers):", err)
  );
}

export async function createServer({ name, iconURL, ownerId, username }) {
  const inviteCode = generateInviteCode();
  const serverRef = await addDoc(collection(db, "servers"), {
    name,
    iconURL: iconURL || "",
    ownerId,
    inviteCode,
    memberIds: [ownerId],
    createdAt: serverTimestamp()
  });

  // Owner membership
  await setDoc(doc(db, "servers", serverRef.id, "members", ownerId), {
    username,
    role: "owner",
    joinedAt: serverTimestamp()
  });

  // Default general channel
  await addDoc(collection(db, "servers", serverRef.id, "channels"), {
    name: "general",
    type: "text",
    createdAt: serverTimestamp()
  });

  return { serverId: serverRef.id, inviteCode };
}

export async function getServer(serverId) {
  const snap = await getDoc(doc(db, "servers", serverId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function updateServer(serverId, data) {
  await updateDoc(doc(db, "servers", serverId), data);
}

export async function deleteServer(serverId) {
  // Best-effort cleanup of subcollections (Firestore does not cascade).
  const batch = writeBatch(db);

  const membersSnap = await getDocsSafe(collection(db, "servers", serverId, "members"));
  membersSnap.forEach((d) => batch.delete(d.ref));

  const channelsSnap = await getDocsSafe(collection(db, "servers", serverId, "channels"));
  for (const ch of channelsSnap.docs) {
    const msgs = await getDocsSafe(collection(db, "servers", serverId, "channels", ch.id, "messages"));
    msgs.forEach((m) => batch.delete(m.ref));
    batch.delete(ch.ref);
  }

  batch.delete(doc(db, "servers", serverId));
  await batch.commit();
}

export async function joinServerByCode(code, { uid, username }) {
  const q = query(collection(db, "servers"), where("inviteCode", "==", code.toUpperCase()));
  const snap = await getDocsSafe(q);
  if (snap.empty) throw new Error("Invite code not found. Double-check the code.");
  const serverDoc = snap.docs[0];
  const serverId = serverDoc.id;
  const data = serverDoc.data();
  if (data.memberIds && data.memberIds.includes(uid)) {
    throw new Error("You are already a member of this server.");
  }
  await setDoc(doc(db, "servers", serverId, "members", uid), {
    username,
    role: "member",
    joinedAt: serverTimestamp()
  });
  await updateDoc(doc(db, "servers", serverId), { memberIds: arrayUnion(uid) });
  return serverId;
}

export async function leaveServer(serverId, uid) {
  await deleteDoc(doc(db, "servers", serverId, "members", uid));
  await updateDoc(doc(db, "servers", serverId), { memberIds: arrayRemove(uid) });
}

/* ----------------------------- MEMBERS ----------------------------- */

export function listenMembers(serverId, callback) {
  const q = query(
    collection(db, "servers", serverId, "members"),
    orderBy("joinedAt", "asc")
  );
  return onSnapshot(
    q,
    (snap) => {
      const members = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(members);
    },
    (err) => console.error("[nb] listener error (members):", err)
  );
}

export async function removeMember(serverId, memberId) {
  await deleteDoc(doc(db, "servers", serverId, "members", memberId));
  await updateDoc(doc(db, "servers", serverId), { memberIds: arrayRemove(memberId) });
}

export async function updateMemberRole(serverId, memberId, role) {
  await updateDoc(doc(db, "servers", serverId, "members", memberId), { role });
}

/* ----------------------------- CHANNELS ----------------------------- */

export function listenChannels(serverId, callback) {
  const q = query(
    collection(db, "servers", serverId, "channels"),
    orderBy("createdAt", "asc")
  );
  return onSnapshot(
    q,
    (snap) => {
      const channels = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(channels);
    },
    (err) => console.error("[nb] listener error (channels):", err)
  );
}

export async function createChannel(serverId, { name, type = "text" }) {
  const ref = await addDoc(collection(db, "servers", serverId, "channels"), {
    name: name.toLowerCase().replace(/\s+/g, "-"),
    type,
    createdAt: serverTimestamp()
  });
  return ref.id;
}

export async function deleteChannel(serverId, channelId) {
  await deleteDoc(doc(db, "servers", serverId, "channels", channelId));
}

/* ----------------------------- MESSAGES ----------------------------- */

export function listenMessages(serverId, channelId, callback) {
  const q = query(
    collection(db, "servers", serverId, "channels", channelId, "messages"),
    orderBy("createdAt", "asc")
  );
  return onSnapshot(
    q,
    (snap) => {
      const messages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(messages);
    },
    (err) => console.error("[nb] listener error (messages):", err)
  );
}

export async function sendMessage(serverId, channelId, { senderId, username, content }) {
  await addDoc(collection(db, "servers", serverId, "channels", channelId, "messages"), {
    senderId,
    username,
    content,
    edited: false,
    createdAt: serverTimestamp()
  });
}

export async function updateMessage(serverId, channelId, messageId, content) {
  await updateDoc(doc(db, "servers", serverId, "channels", channelId, "messages", messageId), {
    content,
    edited: true
  });
}

export async function deleteMessage(serverId, channelId, messageId) {
  await deleteDoc(doc(db, "servers", serverId, "channels", channelId, "messages", messageId));
}

/* ----------------------------- UTILS ----------------------------- */

async function getDocsSafe(q) {
  const { getDocs } = await import("firebase/firestore");
  return getDocs(q);
}
