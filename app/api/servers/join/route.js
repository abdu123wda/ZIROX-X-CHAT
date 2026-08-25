import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { joinServer } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  let code = (body.code || body.inviteLink || "").toString().trim();
  // Accept a full invite link: extract the code segment.
  const m = code.match(/invite\/([A-Za-z0-9]+)/i);
  if (m) code = m[1];
  code = code.toUpperCase();
  try {
    const { serverId } = await joinServer(code, {
      uid: user.uid,
      username: user.username
    });
    return NextResponse.json({ serverId });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
