import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";
import { readSession } from "@/lib/session";
import { getUserBySub, getUserDigits } from "@/lib/users";

export const instant = false;

export default async function MePage() {
  await connection();
  const session = await readSession();
  if (!session) redirect("/auth");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/auth");
  const digits = await getUserDigits(user.id);

  return (
    <main className="field field--pink" style={{ minHeight: "100vh", paddingBottom: 120 }}>
      <AppHeader name={user.name} streak={user.streak} />
      <div className="placeholder">
        <h1>{user.name}</h1>
        <p className="auth-sub">
          {user.role === "guest" ? "Guest" : user.group_code ? `Group ${user.group_code.toUpperCase()}` : "No group"} ·{" "}
          {user.email}
        </p>
        <div className="stat-grid" style={{ marginTop: 18 }}>
          <div className="stat-card">
            <p className="label">Digits</p>
            <div className="stat-value">{digits}</div>
          </div>
          <div className="stat-card">
            <p className="label">XP</p>
            <div className="stat-value">{user.xp}</div>
          </div>
          <div className="stat-card">
            <p className="label">Streak</p>
            <div className="stat-value">{user.streak}d</div>
          </div>
        </div>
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
