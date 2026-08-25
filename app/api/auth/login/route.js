import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";
import { verifyPassword, newToken } from "@/lib/authCrypto";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const { identifier, password } = await req.json();
    if (!identifier || !password)
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });

    const db = await getDb();
    const user = await db.collection("users").findOne({
      $or: [{ email: identifier }, { username: identifier }]
    });
    if (!user || !verifyPassword(password, user.passwordHash))
      throw new Error("Invalid credentials");

    const token = newToken();
    await db.collection("sessions").insertOne({ _id: token, uid: user._id, createdAt: Date.now() });
    const res = NextResponse.json({ ok: true, user: { uid: user._id } });
    res.cookies.set("nb_session", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/"
    });
    return res;
  } catch (e) {
    return NextResponse.json({ error: e.message || "Login failed" }, { status: 401 });
  }
}
