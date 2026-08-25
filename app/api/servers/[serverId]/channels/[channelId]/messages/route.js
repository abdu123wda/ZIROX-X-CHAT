import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { listMessages, sendMessage } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const messages = await listMessages(params.serverId, params.channelId);
  return NextResponse.json({ messages });
}

export async function POST(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { content } = await req.json();
  if (!content || !content.trim())
    return NextResponse.json({ error: "Message required" }, { status: 400 });
  try {
    const { messageId } = await sendMessage(params.serverId, params.channelId, {
      senderId: user.uid,
      username: user.username,
      content: content.trim()
    });
    return NextResponse.json({ messageId });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }
}
