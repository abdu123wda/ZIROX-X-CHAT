import { cookies } from "next/headers";
import { withStore } from "./store";

export async function getSessionUser() {
  const token = cookies().get("nb_session")?.value;
  if (!token) return null;
  const uid = await withStore((store) => store.sessions?.[token] || null);
  if (!uid) return null;
  const user = await withStore((store) => store.users[uid] || null);
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return { uid, ...safe };
}
