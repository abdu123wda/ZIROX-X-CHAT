import { cookies } from "next/headers";
import { getDb } from "./mongo";

export async function getSessionUser() {
  const token = cookies().get("nb_session")?.value;
  if (!token) return null;
  const db = await getDb();
  const session = await db.collection("sessions").findOne({ _id: token });
  if (!session) return null;
  const user = await db.collection("users").findOne({ _id: session.uid });
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return { uid: user._id, ...safe };
}
