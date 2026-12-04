import { connection } from "next/server";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";
import AuthClient from "./AuthClient";

export const instant = false;

export default async function AuthPage() {
  await connection();
  const session = await readSession();
  if (session) {
    const user = await getUserBySub(session.sub);
    if (user && user.role !== "guest") redirect("/app");
  }
  return <AuthClient />;
}
