import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { joinServer } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function POST(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { code } = await req.json();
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
