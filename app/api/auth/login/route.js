import { NextResponse } from "next/server";
import { withStore } from "@/lib/store";
import { verifyPassword, newToken } from "@/lib/authCrypto";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const { identifier, password } = await req.json();
    if (!identifier || !password)
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });

    const uid = await withStore((store) => {
      const user = Object.values(store.users).find(
        (u) => u.email === identifier || u.username === identifier
      );
      if (!user || !verifyPassword(password, user.passwordHash))
        throw new Error("Invalid credentials");
      return user.uid;
    });

    const token = newToken();
    await withStore((store) => {
      store.sessions[token] = uid;
    });
    const res = NextResponse.json({ ok: true, user: { uid } });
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
