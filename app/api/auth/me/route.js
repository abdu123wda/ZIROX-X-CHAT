import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { getDb } from "@/lib/mongo";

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
  const db = await getDb();
  const set = {};
  if (typeof body.username === "string") set.username = body.username;
  if (typeof body.photoURL === "string") set.photoURL = body.photoURL;
  if (typeof body.status === "string") set.status = body.status;
  if (typeof body.bio === "string") set.bio = body.bio.slice(0, 200);
  set.lastSeen = Date.now();
  await db.collection("users").updateOne({ _id: user.uid }, { $set: set });
  return NextResponse.json({ ok: true });
}
