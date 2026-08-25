import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { listChannels, createChannel } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const channels = await listChannels(params.serverId);
  return NextResponse.json({ channels });
}

export async function POST(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { name, type } = await req.json();
  if (!name || !name.trim())
    return NextResponse.json({ error: "Channel name required" }, { status: 400 });
  try {
    const { channelId } = await createChannel(
      params.serverId,
      { name: name.trim(), type: type || "text" },
      user.uid
    );
    return NextResponse.json({ channelId });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }
}
