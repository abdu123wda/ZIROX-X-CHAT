import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = await getDb();
  await db
    .collection("users")
    .updateOne(
      { _id: user.uid },
      { $set: { lastSeen: Date.now(), status: "online" } }
    );
  return NextResponse.json({ ok: true });
}
