import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";

export const instant = false;

export default async function DexPage() {
  await connection();
  const session = await readSession();
  if (!session) redirect("/auth");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/auth");

  return (
    <main className="field">
      <AppHeader name={user.name} streak={user.streak} />
      <div className="placeholder">
        <h1>Dex</h1>
        <p className="auth-sub" style={{ maxWidth: "46ch" }}>
          The 10 × 6 collection is next. Every digit you save in Classic is already counted.
        </p>
        <div className="row" style={{ marginTop: 18 }}>
          <Link className="btn btn--primary" href="/app/play">
            Play a round
          </Link>
          <Link className="btn" href="/app">
            Home
          </Link>
        </div>
      </div>
      <BottomNav />
    </main>
  );
}
