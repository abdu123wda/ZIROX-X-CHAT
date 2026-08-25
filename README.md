# nothingbeat

A simple, fast, web-based community communication platform inspired by Discord.
Built with **Next.js (App Router)**, **React**, **Firebase Authentication** and
**Cloud Firestore**. No external APIs, no paid integrations, no Storage — just
text communication and server management.

> Designed with a modern, animated "Dark‑Tech" UI (light appearance included),
> Poppins font, and a clean Discord‑inspired but original layout.

---

## ✨ Features (MVP)

- **Authentication** — sign up, log in, log out (Firebase Auth, email/password)
- **Servers** — create, join (by invite code), leave, delete (owner), sidebar
- **Channels** — create & delete text channels (owner only)
- **Messaging** — send, edit (own), delete (own), real‑time updates, timestamps
- **Members** — owner/member roles, member list, leave/remove, online status
- **Profiles** — username, profile‑picture URL, status, appearance toggle
- **Security** — Firestore rules restrict data to the right users
- **UI** — fully responsive, animated (framer‑motion), keyboard‑friendly,
  dark/light theme with a fixed toggle

---

## 🧱 Tech stack

| Layer        | Choice                                   |
| ------------ | ---------------------------------------- |
| Framework    | Next.js 14 (App Router)                  |
| UI           | React 18, framer‑motion, lucide‑react    |
| Font         | Poppins (via `next/font/google`)         |
| Auth         | Firebase Authentication                  |
| Database     | Cloud Firestore                          |
| Hosting      | Any static/Node host (Vercel friendly)   |

The Firebase config is already in `lib/firebase.js`. It uses only Auth + Firestore,
which are available on Firebase's **free (Spark)** plan — no billing required.

---

## 🚀 Getting started

```bash
# 1. Install dependencies
npm install

# 2. Run the dev server
npm run dev
# open http://localhost:3000
```

Production build / start:

```bash
npm run build
npm start
```

---

## 🔥 Firebase setup

1. Create a project in the [Firebase Console](https://console.firebase.google.com).
2. **Authentication → Sign‑in method → Email/Password** → enable it.
3. **Firestore Database → Create database** (start in production mode or test
   mode — the rules below will be applied explicitly).
4. The web app config is already filled in `lib/firebase.js` (the project you
   provided). If you later use your own project, edit that file.

### Deploy the security rules

The rules are in **`firestore.rules`** at the project root. Apply them with the
Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
firebase init firestore   # select your project, use firestore.rules
firebase deploy --only firestore:rules
```

Or paste the contents of `firestore.rules` directly into
**Firestore → Rules** in the Firebase Console and click *Publish*.

---

## 🗄️ Data structure (auto‑generated)

Documents are created automatically as you use the app — you don't need to
seed anything.

```
users/{userId}
  ├── username
  ├── email
  ├── photoURL
  ├── status          ("online" | "idle" | "offline")
  └── createdAt

servers/{serverId}
  ├── name
  ├── ownerId
  ├── iconURL
  ├── inviteCode      (used to join)
  ├── memberIds[]     (uids — used to list a user's servers)
  └── createdAt

servers/{serverId}/members/{userId}
  ├── username
  ├── role            ("owner" | "member")
  └── joinedAt

servers/{serverId}/channels/{channelId}
  ├── name
  ├── type            ("text")
  └── createdAt

servers/{serverId}/channels/{channelId}/messages/{messageId}
  ├── senderId
  ├── username
  ├── content
  ├── edited          (bool)
  └── createdAt
```

**Lifecycle**
- Signing up creates the `users/{uid}` document.
- Creating a server creates the server doc, the owner `members` doc, and a
  default `#general` channel.
- Joining by invite code adds a `members` doc and the uid to `memberIds`.
- Leaving removes both; deleting (owner) cleans the server and its subcollections.

---

## 🔒 Security model

Rules enforce (see `firestore.rules`):

- Any signed‑in user can **read** server metadata (needed to join via code).
- A user can **edit only their own** profile.
- Messages can be **created only by the member who is the sender** and
  **edited/deleted only by their author** (owners may also delete any message).
- Channels and messages are readable only by **server members**.
- Only the **server owner** can update/delete the server, manage channels, and
  remove/role members.

---

## 📁 Project structure

```
app/
  layout.js          Root layout, Poppins font, theme bootstrap, providers
  globals.css        Theme variables + all styling/animations
  page.js            Landing page
  login/page.js      Login screen
  register/page.js   Sign‑up screen
  home/page.js       Main app (server/channel/member rails + chat)
components/          Rails, chat, modals, avatar, theme toggle, providers
context/             AuthContext, ThemeContext
lib/
  firebase.js        Firebase init (config)
  db.js              All Firestore read/write + real‑time listeners
firestore.rules      Security rules to publish in Firebase
```

---

## 🧭 Build order followed

Auth → Profiles → Servers → Channels → Real‑time messaging →
Member permissions → Responsive/animated UI → Firestore rules.

## 🚫 Not in this version (future)

Voice/video, screen share, bots, complex moderation, payments, third‑party
integrations.
