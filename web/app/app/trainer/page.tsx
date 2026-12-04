import { connection } from "next/server";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import TrainerClient from "./TrainerClient";

export const instant = false;

export default async function TrainerPage() {
  await connection();
  const session = await readSession();
  if (!session) redirect("/start");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/start");
  return <TrainerClient />;
}
