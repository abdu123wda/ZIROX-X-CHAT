import fs from "fs/promises";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const BAK_PATH = path.join(DATA_DIR, "store.json.bak");

function emptyStore() {
  return {
    users: {},
    servers: {},
    sessions: {},
    signals: {},
    friends: {}, // friends[uid][otherUid] = { status: "incoming"|"outgoing"|"accepted", username }
    dms: {} // dms[key][messages][msgId] = { id, senderId, username, content, edited, createdAt }
  };
}

async function ensure() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(STORE_PATH);
  } catch {
    await fs.writeFile(STORE_PATH, JSON.stringify(emptyStore(), null, 2));
  }
}

async function tryRead(p) {
  try {
    return await fs.readFile(p, "utf8");
  } catch {
    return null;
  }
}

// Ensure all expected top-level keys exist, so older data files (written
// before a key was introduced) keep working.
function normalize(store) {
  if (!store || typeof store !== "object" || Array.isArray(store)) return emptyStore();
  store.users = store.users || {};
  store.servers = store.servers || {};
  store.sessions = store.sessions || {};
  store.signals = store.signals || {};
  store.friends = store.friends || {};
  store.dms = store.dms || {};

  // Repair individual servers so older / partially-written records that lack
  // expected sub-fields don't crash read helpers (e.g. `s.memberIds.includes`).
  for (const s of Object.values(store.servers)) {
    if (!s || typeof s !== "object") continue;
    s.memberIds = Array.isArray(s.memberIds) ? s.memberIds : [];
    s.members = s.members || {};
    s.channels = s.channels || {};
    s.inviteCodes = s.inviteCodes || {};
    for (const ch of Object.values(s.channels)) {
      if (ch && typeof ch === "object") ch.messages = ch.messages || {};
    }
  }

  // Repair sessions/signals shape.
  for (const sess of Object.values(store.sessions)) {
    if (sess && typeof sess === "object") sess.expiresAt = sess.expiresAt || 0;
  }
  for (const key of Object.keys(store.signals)) {
    if (!store.signals[key] || typeof store.signals[key] !== "object") {
      store.signals[key] = { participants: {}, signals: [] };
    }
  }

  // Repair friends/dms shape.
  for (const uid of Object.keys(store.friends)) {
    if (!store.friends[uid] || typeof store.friends[uid] !== "object") store.friends[uid] = {};
  }
  for (const key of Object.keys(store.dms)) {
    if (!store.dms[key] || typeof store.dms[key] !== "object") store.dms[key] = [];
  }
  return store;
}

// Read the store, tolerating corruption: fall back to the backup, and if both
// are bad, reset to an empty store (and repair the broken file on disk).
async function readStore() {
  let raw = await tryRead(STORE_PATH);
  let good = STORE_PATH;

  const attempt = (text, src, backupPath) => {
    if (text == null) return null;
    try {
      return normalize(JSON.parse(text));
    } catch {
      return null;
    }
  };

  let store = attempt(raw, STORE_PATH, BAK_PATH);
  if (store) return store;

  // primary corrupt or missing -> try backup
  const bak = await tryRead(BAK_PATH);
  store = attempt(bak, BAK_PATH, null);
  if (store) {
    await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2)).catch(() => {});
    return store;
  }

  // both bad -> reset cleanly
  store = emptyStore();
  await fs
    .writeFile(STORE_PATH, JSON.stringify(store, null, 2))
    .catch(() => {});
  return store;
}

// Atomic write: write to a temp file then rename, and keep a backup copy.
async function writeStore(store) {
  const tmp = STORE_PATH + ".tmp";
  const content = JSON.stringify(store, null, 2);
  await fs.writeFile(tmp, content);
  await fs.rename(tmp, STORE_PATH);
  await fs.copyFile(STORE_PATH, BAK_PATH).catch(() => {});
}

// Serialize all reads/writes so concurrent API calls don't corrupt the file.
let lock = Promise.resolve();

export async function withStore(fn) {
  await ensure();
  const prev = lock;
  let release;
  lock = new Promise((r) => (release = r));
  await prev;
  try {
    const store = await readStore();
    const result = await fn(store);
    await writeStore(store);
    return result;
  } finally {
    release();
  }
}

export function empty() {
  return emptyStore();
}
