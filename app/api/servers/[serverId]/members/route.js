import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { listMembers } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const members = await listMembers(params.serverId);
  return NextResponse.json({ members });
}
