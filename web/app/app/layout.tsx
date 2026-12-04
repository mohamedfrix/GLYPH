import { connection } from "next/server";
import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import { avatarUrl } from "@/lib/avatar";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";

export const instant = false;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const session = await readSession();
  if (!session) redirect("/auth");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/auth");

  return (
    <AppShell
      name={user.name}
      avatar={avatarUrl(user)}
      streak={user.streak}
      isGuest={user.role === "guest"}
    >
      {children}
    </AppShell>
  );
}
