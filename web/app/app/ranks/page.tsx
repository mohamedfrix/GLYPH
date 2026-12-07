import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { avatarUrlFromConfig } from "@/lib/avatar";
import ModelDetailsButton from "@/components/ModelDetailsButton";
import { getT } from "@/lib/i18n-server";
import { readSession } from "@/lib/session";
import {
  getDatasetLeaderboard,
  getLeaderboard,
  getModelLeaderboard,
  getUserBySub,
} from "@/lib/users";

export const instant = false;

type Tab = "players" | "models" | "data";

type Entry = {
  uid: string;
  name: string;
  avatarSeed: string | null;
  score: number;
  label: string;
  sub?: string;
  href?: string;
  modelId?: string;
};

function Podium({ entries, currentId }: { entries: Entry[]; currentId: string }) {
  if (entries.length === 0) return null;
  const order = [1, 0, 2].filter((index) => entries[index]);
  const layout = entries.length === 1 ? "podium--single" : entries.length === 2 ? "podium--two" : "";
  return (
    <div className={`podium ${layout}`}>
      {order.map((index) => {
        const entry = entries[index];
        const place = index + 1;
        return (
          <article className={`podium-place podium-place--${place} ${entry.uid === currentId ? "is-you" : ""}`} key={`${entry.uid}-${place}`}>
            <span className="podium-rank">{place}</span>
            {place === 1 ? <span className="podium-crown" aria-hidden="true">♛</span> : null}
            <img
              className="podium-avatar"
              src={avatarUrlFromConfig({ seed: entry.avatarSeed ?? entry.name })}
              alt=""
            />
            {entry.href ? (
              <Link className="podium-name" href={entry.href}>{entry.name}</Link>
            ) : (
              <strong className="podium-name">{entry.name}</strong>
            )}
            {entry.sub ? <span className="podium-sub">{entry.sub}</span> : null}
            {entry.modelId ? <ModelDetailsButton modelId={entry.modelId} /> : null}
            <span className="podium-score">
              {entry.score.toLocaleString("en-US")} <small>{entry.label}</small>
            </span>
          </article>
        );
      })}
    </div>
  );
}

export default async function RanksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const { t } = await getT();
  const params = await searchParams;
  const tab: Tab = params.tab === "models" || params.tab === "data" ? params.tab : "players";

  const session = await readSession();
  if (!session) redirect("/auth");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/auth");

  const [board, models, dataset] = await Promise.all([
    getLeaderboard(20),
    getModelLeaderboard(20),
    getDatasetLeaderboard(20),
  ]);

  const entries: Entry[] =
    tab === "players"
      ? board.map((row) => ({
          uid: row.id,
          name: row.name,
          avatarSeed: row.avatar_seed,
          score: row.xp,
          label: t("ranks.xpShort"),
        }))
      : tab === "models"
        ? models.map((run) => ({
            uid: run.user,
            name: run.user_name ?? run.name,
            avatarSeed: run.avatar_seed ?? null,
            score: Math.round(run.accuracy * 100),
            label: "%",
            sub: run.name,
            href: `/app/models/${run.id}`,
            modelId: run.id,
          }))
        : dataset.map((row) => ({
            uid: row.user,
            name: row.name,
            avatarSeed: row.avatar_seed,
            score: row.digits,
            label: t("ranks.digitsShort"),
          }));

  const podium = entries.slice(0, 3);
  const rest = entries.slice(3);
  const tabs: { id: Tab; label: string }[] = [
    { id: "players", label: t("ranks.tabPlayers") },
    { id: "models", label: t("ranks.tabModels") },
    { id: "data", label: t("ranks.tabData") },
  ];
  const description =
    tab === "players"
      ? t("ranks.playersSub")
      : tab === "models"
        ? t("ranks.modelsSub")
        : t("ranks.dataSub");
  const empty =
    tab === "players" ? t("home.noRounds") : tab === "models" ? t("ranks.noModels") : t("ranks.noData");

  return (
    <main className="field field--sky ranks-page">
      <div className="ranks-wrap">
        <header>
          <h1 className="display">{t("ranks.title")}</h1>
          <p className="auth-sub">{t("ranks.sub")}</p>
        </header>

        <nav className="ranks-tabs" aria-label={t("ranks.title")}>
          {tabs.map((item) => (
            <Link
              key={item.id}
              href={`/app/ranks?tab=${item.id}`}
              data-tour={`ranks-tab-${item.id}`}
              className={`ranks-tab ${tab === item.id ? "is-active" : ""}`}
              aria-current={tab === item.id ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <section className="ranks-hero card">
          <div>
            <p className="label">{t("ranks.topThree")}</p>
            <h2>{description}</h2>
          </div>
          <Link className="btn btn--primary" href={tab === "models" ? "/app/trainer" : "/app/play"}>
            {tab === "models" ? t("ranks.train") : t("ranks.play")}
          </Link>
        </section>

        {tab === "models" ? (
          <section className="card" style={{ padding: 16 }}>
            <p className="label" style={{ marginTop: 0 }}>{t("models.ttlTitle")}</p>
            <p className="caption" style={{ margin: 0 }}>{t("models.ttlBody")}</p>
          </section>
        ) : null}

        {podium.length > 0 ? <Podium entries={podium} currentId={user.id} /> : <p className="card ranks-empty">{empty}</p>}

        {rest.length > 0 ? (
          <section className="card ranks-list" aria-label={t("ranks.everyone")}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h2 className="section-title" style={{ fontSize: 24, margin: 0 }}>{t("ranks.everyone")}</h2>
              <span className="caption">{t("ranks.count", { count: entries.length })}</span>
            </div>
            {rest.map((entry, index) => (
              <div className={`board-row ${entry.uid === user.id ? "board-you" : ""}`} key={`${entry.uid}-${index}`}>
                <span className="board-rank">{index + 4}</span>
                <img
                  className="board-avatar"
                  src={avatarUrlFromConfig({ seed: entry.avatarSeed ?? entry.name })}
                  alt=""
                />
                <span className="board-name">
                  {entry.href ? <Link href={entry.href}>{entry.name}</Link> : entry.name}
                  {entry.sub ? <small className="board-sub">{entry.sub}</small> : null}
                </span>
                {entry.modelId ? <ModelDetailsButton modelId={entry.modelId} /> : null}
                <span className="board-xp">
                  {entry.score.toLocaleString("en-US")} {entry.label}
                </span>
              </div>
            ))}
          </section>
        ) : null}
      </div>
    </main>
  );
}
