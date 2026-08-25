import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { hashPassword, newId, newToken } from "@/lib/authCrypto";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const { email, username, password } = await req.json();
    if (!email || !username || !password)
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    if (password.length < 6)
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });

    const db = await getDb();
    const taken = await db.collection("users").findOne({
      $or: [{ email }, { username }]
    });
    if (taken) throw new Error("Username or email already taken");

    const uid = newId();
    await db.collection("users").insertOne({
      _id: uid,
      email,
      username,
      passwordHash: hashPassword(password),
      photoURL: "",
      bio: "",
      status: "online",
      lastSeen: Date.now(),
      createdAt: Date.now()
    });

    const token = newToken();
    await db.collection("sessions").insertOne({ _id: token, uid, createdAt: Date.now() });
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
