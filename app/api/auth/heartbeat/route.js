import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { withStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await withStore((store) => {
    const u = store.users[user.uid];
    if (u) {
      u.lastSeen = Date.now();
      u.status = "online";
    }
  });
  return NextResponse.json({ ok: true });
}
