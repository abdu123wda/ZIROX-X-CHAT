import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { withStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ user: null }, { status: 200 });
  const { uid, username, email, photoURL, status, bio } = user;
  return NextResponse.json({
    user: { uid, username, email, photoURL, status, bio }
  });
}

export async function PATCH(req) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  await withStore((store) => {
    const u = store.users[user.uid];
    if (!u) return;
    if (typeof body.username === "string") u.username = body.username;
    if (typeof body.photoURL === "string") u.photoURL = body.photoURL;
    if (typeof body.status === "string") u.status = body.status;
    if (typeof body.bio === "string") u.bio = body.bio.slice(0, 200);
    u.lastSeen = Date.now();
  });
  return NextResponse.json({ ok: true });
}

