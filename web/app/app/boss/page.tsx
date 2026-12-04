import { connection } from "next/server";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import BossClient from "./BossClient";

export const instant = false;

export default async function BossPage() {
  await connection();
  const session = await readSession();
  if (!session) redirect("/start");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/start");
  const initialTarget = user.id.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0) % 10;
  return <BossClient initialTarget={initialTarget} />;
}
