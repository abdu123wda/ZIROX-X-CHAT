import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { deleteChannel } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function DELETE(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const r = await deleteChannel(params.serverId, params.channelId, user.uid);
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }
}
