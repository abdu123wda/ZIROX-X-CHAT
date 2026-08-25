import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { listServers, createServer } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const servers = await listServers(user.uid);
  return NextResponse.json({ servers });
}

export async function POST(req) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { name, iconURL } = await req.json();
  if (!name || !name.trim())
    return NextResponse.json({ error: "Server name required" }, { status: 400 });
  const { serverId, inviteCode } = await createServer({
    name: name.trim(),
    iconURL,
    ownerId: user.uid,
    username: user.username
  });
  return NextResponse.json({ serverId, inviteCode });
}
