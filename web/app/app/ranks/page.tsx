import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";
import { readSession } from "@/lib/session";
import { getLeaderboard, getUserBySub } from "@/lib/users";

export const instant = false;

export default async function RanksPage() {
  await connection();
  const session = await readSession();
  if (!session) redirect("/auth");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/auth");

  const board = await getLeaderboard(20);

  return (
    <main className="field field--sky" style={{ minHeight: "100vh", paddingBottom: 120 }}>
      <AppHeader name={user.name} streak={user.streak} />
      <div className="placeholder">
        <h1>Ranks</h1>
        <p className="auth-sub">Weekly XP. Groups and tabs are next.</p>
        <div className="card" style={{ padding: 20, marginTop: 18 }}>
          {board.length === 0 ? (
            <p className="caption">No rounds yet. Be the first.</p>
          ) : (
            board.map((row, index) => (
              <div className="board-row" key={`${row.name}-${index}`}>
                <span className="board-rank">{index + 1}</span>
                <span className="board-name">{row.name}</span>
                <span className="board-xp">{row.xp.toLocaleString("en-US")} XP</span>
              </div>
            ))
          )}
        </div>
        <div className="row" style={{ marginTop: 18 }}>
          <Link className="btn btn--primary" href="/app/play">
            Play a round
          </Link>
        </div>
      </div>
      <BottomNav />
    </main>
  );
}
