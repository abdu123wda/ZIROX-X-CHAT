import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/serverSession";
import { callState, addSignal, upsertParticipant, removeParticipant } from "@/lib/serverApi";

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const state = await callState(params.serverId, params.channelId, user.uid);
  return NextResponse.json(state);
}

export async function POST(req, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  try {
    if (body.kind === "signal") {
      await addSignal(params.serverId, params.channelId, {
        from: user.uid,
        to: body.to,
        kind: body.signalKind,
        payload: body.payload
      });
    } else if (body.kind === "join") {
      await upsertParticipant(params.serverId, params.channelId, user.uid, {
        username: user.username,
        hasVideo: !!body.hasVideo,
        sharing: !!body.sharing
      });
    } else if (body.kind === "leave") {
      await removeParticipant(params.serverId, params.channelId, user.uid);
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
