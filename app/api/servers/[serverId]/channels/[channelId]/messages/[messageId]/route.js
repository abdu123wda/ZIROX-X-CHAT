import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { editMessage, deleteMessage } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function PATCH(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { content } = await req.json();
  try {
    const r = await editMessage(
      params.serverId,
      params.channelId,
      params.messageId,
      content,
      user.uid
    );
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }
}

export async function DELETE(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const r = await deleteMessage(
      params.serverId,
      params.channelId,
      params.messageId,
      user.uid
    );
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }
}
