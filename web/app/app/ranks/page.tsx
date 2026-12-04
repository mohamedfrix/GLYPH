import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";
import { avatarUrl, avatarUrlFromConfig } from "@/lib/avatar";
import { getT } from "@/lib/i18n-server";
import { readSession } from "@/lib/session";
import { getLeaderboard, getModelLeaderboard, getUserBySub } from "@/lib/users";

export const instant = false;

export default async function RanksPage() {
  await connection();
  const { t } = await getT();
  const session = await readSession();
  if (!session) redirect("/start");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/start");

  const [board, models] = await Promise.all([getLeaderboard(20), getModelLeaderboard(20)]);

  return (
    <main className="field field--sky ranks-page">
      <AppHeader name={user.name} streak={user.streak} avatar={avatarUrl(user)} />
      <div className="ranks-wrap">
        <header>
          <h1 className="display">{t("ranks.title")}</h1>
          <p className="auth-sub">{t("ranks.sub")}</p>
        </header>

        <div className="ranks-grid">
          <section className="card ranks-board">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h2 className="section-title" style={{ fontSize: 26, margin: 0 }}>{t("ranks.players")}</h2>
              <Link className="btn" href="/app/play">{t("ranks.play")}</Link>
            </div>
            {board.length === 0 ? <p className="caption">{t("home.noRounds")}</p> : null}
            {board.map((row, index) => (
              <div className={`board-row ${row.id === user.id ? "board-you" : ""}`} key={`${row.name}-${index}`}>
                <span className="board-rank">{index + 1}</span>
                <img className="board-avatar" src={avatarUrlFromConfig({ seed: row.avatar_seed ?? row.name })} alt="" />
                <span className="board-name">{row.name}</span>
                <span className="board-xp">{row.xp.toLocaleString("en-US")} XP</span>
              </div>
            ))}
          </section>

          <section className="card ranks-board">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h2 className="section-title" style={{ fontSize: 26, margin: 0 }}>{t("ranks.models")}</h2>
              <Link className="btn btn--primary" href="/app/trainer">{t("ranks.train")}</Link>
            </div>
            {models.length === 0 ? <p className="caption">{t("ranks.noModels")}</p> : null}
            {models.map((run, index) => (
              <div className="board-row" key={run.id}>
                <span className="board-rank">{index + 1}</span>
                <img className="board-avatar" src={avatarUrlFromConfig({ seed: run.avatar_seed ?? run.user_name ?? run.name })} alt="" />
                <span className="board-name">
                  {run.user_name ?? run.name}
                  <small className="board-sub">{run.name}</small>
                </span>
                <span className="board-xp">{Math.round(run.accuracy * 100)}%</span>
              </div>
            ))}
          </section>
        </div>
      </div>
      <BottomNav />
    </main>
  );
}
