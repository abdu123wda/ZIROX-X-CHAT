import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { listDmMessages, sendDm } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const messages = await listDmMessages(user.uid, params.friendUid);
    return NextResponse.json({ messages });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }
}

export async function POST(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { content } = await req.json();
  if (!content || !content.trim())
    return NextResponse.json({ error: "Message required" }, { status: 400 });
  try {
    const { messageId } = await sendDm(user.uid, params.friendUid, {
      username: user.username,
      content: content.trim()
    });
    return NextResponse.json({ messageId });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }
}
