import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const token = req.cookies.get("nb_session")?.value;
  if (token) {
    const db = await getDb();
    await db.collection("sessions").deleteOne({ _id: token });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set("nb_session", "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
