import { connection } from "next/server";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";
import { getUserBySub, listGroups } from "@/lib/users";
import AuthClient from "./AuthClient";

export const instant = false;

export default async function AuthPage() {
  await connection();

  const session = await readSession();
  const user = session ? await getUserBySub(session.sub) : null;

  if (user && user.group_code) redirect("/app");

  const groups = await listGroups();

  return (
    <AuthClient
      groups={groups.map((group) => ({ id: group.id, name: group.name, code: group.code }))}
      initialUser={
        user && user.role !== "guest" ? { name: user.name, group_code: user.group_code } : null
      }
    />
  );
}
