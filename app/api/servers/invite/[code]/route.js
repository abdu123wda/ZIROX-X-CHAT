import { NextResponse } from "next/server";
import { resolveInvite } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  try {
    const info = await resolveInvite(params.code);
    return NextResponse.json(info);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 404 });
  }
}
