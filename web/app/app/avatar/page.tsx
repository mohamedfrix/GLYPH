import { connection } from "next/server";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import AvatarBuilder from "./AvatarBuilder";

export const instant = false;

export default async function AvatarPage() {
  await connection();
  const session = await readSession();
  if (!session) redirect("/start");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/start");

  return <AvatarBuilder initialSeed={user.avatar_seed ?? user.google_sub} initialConfig={user.avatar_config ?? "{}"}
      xp={user.xp} />;
}
