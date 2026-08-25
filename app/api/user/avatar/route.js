import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { getSessionUser } from "@/lib/serverSession";
import { withStore } from "@/lib/store";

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

  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const dir = path.join(process.cwd(), "public", "avatars");
  await fs.mkdir(dir, { recursive: true });
  const name = `${user.uid}-${Date.now()}.${ext}`;
  await fs.writeFile(path.join(dir, name), buf);

  const url = `/avatars/${name}`;
  await withStore((store) => {
    const u = store.users[user.uid];
    if (u) u.photoURL = url;
  });
  return NextResponse.json({ ok: true, url });
}
