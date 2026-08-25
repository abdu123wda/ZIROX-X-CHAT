import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { getDb } from "@/lib/mongo";

export const dynamic = "force-dynamic";

const MAX_BYTES = 3 * 1024 * 1024; // 3MB
const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

export async function POST(req) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let form;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload" }, { status: 400 });
  }
  const file = form.get("file");
  if (!file || typeof file === "string")
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  if (!ALLOWED.has(file.type))
    return NextResponse.json(
      { error: "Only PNG, JPG, WEBP or GIF images are allowed." },
      { status: 400 }
    );
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length > MAX_BYTES)
    return NextResponse.json({ error: "Image too large (max 3MB)." }, { status: 400 });

  // Store the picture inline as a data URL so it works on read-only / serverless
  // filesystems (no local file writes needed). The Avatar component renders it
  // directly.
  const dataUrl = `data:${file.type};base64,${buf.toString("base64")}`;
  const db = await getDb();
  await db.collection("users").updateOne({ _id: user.uid }, { $set: { photoURL: dataUrl } });
  return NextResponse.json({ ok: true, url: dataUrl });
}
