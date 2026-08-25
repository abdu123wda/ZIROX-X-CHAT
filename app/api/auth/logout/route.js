import { NextResponse } from "next/server";
import { withStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const token = req.cookies.get("nb_session")?.value;
  if (token) {
    await withStore((store) => {
      delete store.sessions[token];
    });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set("nb_session", "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
