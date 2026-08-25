import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { leaveServer } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function POST(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const r = await leaveServer(params.serverId, user.uid);
  return NextResponse.json(r);
}
