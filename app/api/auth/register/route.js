import { NextResponse } from "next/server";
import { withStore } from "@/lib/store";
import { hashPassword, newId, newToken } from "@/lib/authCrypto";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const { email, username, password } = await req.json();
    if (!email || !username || !password)
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    if (password.length < 6)
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });

    const uid = newId();
    await withStore((store) => {
      const taken = Object.values(store.users).some(
        (u) => u.email === email || u.username === username
      );
      if (taken) throw new Error("Username or email already taken");
      store.users[uid] = {
        uid,
        email,
        username,
        passwordHash: hashPassword(password),
        photoURL: "",
        bio: "",
        status: "online",
        lastSeen: Date.now(),
        createdAt: Date.now()
      };
    });

    const token = newToken();
    await withStore((store) => {
      store.sessions[token] = uid;
    });
    const res = NextResponse.json({ ok: true, user: { uid, username, email } });
    res.cookies.set("nb_session", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/"
    });
    return res;
  } catch (e) {
    return NextResponse.json({ error: e.message || "Registration failed" }, { status: 400 });
  }
}
