import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { respondFriendRequest } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function POST(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { action } = await req.json();
  try {
    const r = await respondFriendRequest(
      user.uid,
      params.friendUid,
      action === "accept"
    );
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
