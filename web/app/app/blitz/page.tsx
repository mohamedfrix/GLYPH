import { connection } from "next/server";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import PlayClient from "../play/PlayClient";

export const instant = false;

export default async function BlitzPage() {
  await connection();
  const session = await readSession();
  if (!session) redirect("/start");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/start");
  return <PlayClient name={user.name} mode="blitz" />;
}
