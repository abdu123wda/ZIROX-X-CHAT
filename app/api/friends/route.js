import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { listFriends, sendFriendRequest } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = await listFriends(user.uid);
  return NextResponse.json(data);
}

export async function POST(req) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { toUsername } = await req.json();
  try {
    const r = await sendFriendRequest(user.uid, user.username, toUsername);
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
