import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ConsentBanner from "@/components/ConsentBanner";
import ConnectAccount from "@/components/ConnectAccount";
import TourBlitzCard from "@/components/TourBlitzCard";
import TourReplayButton from "@/components/TourReplayButton";
import KioskReset from "@/components/KioskReset";
import { avatarUrl, avatarUrlFromConfig } from "@/lib/avatar";
import { getT } from "@/lib/i18n-server";
import { readSession } from "@/lib/session";
import {
  getLeaderboard,
  getModelLeaderboard,
  getUserBestModel,
  getUserBySub,
  getUserDatasetCounts,
  getUserDigits,
  getUserDigitsToday,
  getUserRank,
  getQuestStatus,
} from "@/lib/users";

export const instant = false;

export default async function HomePage() {
  await connection();
  const { t } = await getT();
  const session = await readSession();
  if (!session) redirect("/auth");

  const user = await getUserBySub(session.sub);
  if (!user) redirect("/auth");
  const store = await cookies();
  const isKiosk = store.get("glyph_session_type")?.value === "kiosk";

  const [digits, digitsToday, rank, countRows, bestModel, board, models, quests] = await Promise.all([
    getUserDigits(user.id),
    getUserDigitsToday(user.id),
    getUserRank(user.xp),
    getUserDatasetCounts(user.id),
    getUserBestModel(user.id),
    getLeaderboard(3),
    getModelLeaderboard(3),
    getQuestStatus(user.id),
  ]);

  const counts = new Map(countRows.map((row) => [row.label, row.n]));
  const isGuest = user.role === "guest";
  const firstName = isGuest ? t("common.guest") : user.name.split(" ")[0] || t("common.guest");
  const avatar = avatarUrl(user);
  const bestAccuracy = bestModel ? Math.round(bestModel.accuracy * 100) : null;

  return (
    <main className="field">

      <div className="app-content">
        <div className="app-greeting">
          <h1>{t("home.greeting", { name: firstName })}</h1>
          <p>{isGuest ? t("home.guestSub") : t("home.playerSub", { streak: user.streak })}</p>
        </div>
        <ConsentBanner />
        <TourReplayButton />

        <ConnectAccount isGuest={isGuest} name={user.name} email={user.email} avatar={avatar} />

        <div className="stat-grid">
          <div className="stat-card">
            <p className="label">{t("common.digits")}</p>
            <div className="stat-value">{digits.toLocaleString("en-US")}</div>
            <div className="stat-delta">{t("home.today", { count: digitsToday })}</div>
          </div>
          <div className="stat-card">
            <p className="label">{t("common.xp")}</p>
            <div className="stat-value">{user.xp.toLocaleString("en-US")}</div>
            <div className="stat-delta">{t("common.level")} {Math.floor(user.xp / 300) + 1}</div>
          </div>
          <div className="stat-card">
            <p className="label">{t("common.streak")}</p>
            <div className="stat-value">{t("common.dayShort", { count: user.streak })}</div>
            <div className="stat-delta">{user.streak > 0 ? t("home.streakKeep") : t("home.streakStart")}</div>
          </div>
          <div className="stat-card">
            <p className="label">{t("common.rank")}</p>
            <div className="stat-value">{rank > 0 ? `#${rank}` : "—"}</div>
            <div className="stat-delta">{t("home.weekly")}</div>
          </div>
        </div>

        <div className="app-columns">
          <div className="app-col">
            <section className="card dataset-card">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h2 className="section-title" style={{ fontSize: 24, margin: 0 }}>{t("home.dataset")}</h2>
                <span className="chip">{t("home.datasetCount", { count: digits })}</span>
              </div>
              <p className="caption" style={{ margin: "6px 0 10px" }}>{t("home.datasetHint")}</p>
              <div className="dataset-mini-grid">
                {Array.from({ length: 10 }, (_, digit) => (
                  <div className="dataset-mini" key={digit}>
                    <span>{digit}</span>
                    <strong>{counts.get(digit) ?? 0}</strong>
                  </div>
                ))}
              </div>
              <Link className="text-link" href="/app/play" style={{ display: "inline-block", marginTop: 10, fontWeight: 800 }}>
                {t("common.play")} →
              </Link>
            </section>

            <section className="card model-summary">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h2 className="section-title" style={{ fontSize: 24, margin: 0 }}>{t("home.model")}</h2>
                <span className="chip">{bestModel ? bestModel.preset : "—"}</span>
              </div>
              {bestModel ? (
                <>
                  <div className="model-summary__score">{bestAccuracy}%</div>
                  <p className="caption">{t("home.modelBest", { accuracy: bestAccuracy ?? 0 })} · {bestModel.params.toLocaleString("en-US")} {t("common.params")}</p>
                  <Link className="text-link" href={`/app/models/${bestModel.id}`} style={{ display: "inline-block", fontWeight: 800, marginTop: 4 }}>
                    {t("modelCard.title")} →
                  </Link>
                  <p className="caption" style={{ marginTop: 6 }}>{t("models.ttlBody")}</p>
                </>
              ) : (
                <p className="caption" style={{ marginTop: 8 }}>{t("home.modelEmpty")}</p>
              )}
              <Link className="btn btn--primary" href="/app/trainer" style={{ marginTop: 10, width: "fit-content" }}>
                {t("home.train")} →
              </Link>
            </section>

            <section>
              <h2 className="section-title">{t("common.play")}</h2>
              <div className="mode-grid">
                <Link href="/app/play" className="mode-card mode-card--yellow" aria-label={t("home.classic")}>
                  <span className="mode-card__index">01</span>
                  <span className="mode-card__title">{t("home.classic")}</span>
                  <span className="mode-card__body">{t("home.classicBody")}</span>
                  <span className="mode-card__arrow" aria-hidden="true">→</span>
                </Link>
                <div className="mode-card mode-card--mint mode-card--disabled" aria-disabled="true">
                  <span className="mode-card__index">02</span>
                  <span className="mode-card__title">{t("home.daily")}</span>
                  <span className="mode-card__body">{t("home.dailyBody")}</span>
                  <span className="mode-card__chips"><span className="chip">{t("common.soon")}</span></span>
                </div>
                <Link href="/app/boss" className="mode-card mode-card--lavender">
                  <span className="mode-card__index">03</span>
                  <span className="mode-card__title">{t("home.boss")}</span>
                  <span className="mode-card__body">{t("home.bossBody")}</span>
                  <span className="mode-card__arrow" aria-hidden="true">→</span>
                </Link>
                <TourBlitzCard />
              </div>
            </section>

            <section>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h2 className="section-title" style={{ margin: 0 }}>{t("home.challenges")}</h2>
                <Link className="text-link" href="/app/challenges" style={{ fontWeight: 800 }}>
                  {t("challenges.viewAll")} →
                </Link>
              </div>
              <div className="mode-grid" style={{ gridTemplateColumns: "minmax(0, 1fr)", marginTop: 12 }}>
                <Link
                  href="/app/challenges/the-forgetting"
                  className="mode-card mode-card--sky mode-card--challenge"
                  aria-label={t("challenge.forgetting")}
                  style={{ minHeight: 190 }}
                >
                  <Image
                    src="/brand/mascot/png/B4-expression-confident-256.png"
                    alt=""
                    width={132}
                    height={132}
                    className="mode-card__mascot"
                  />
                  <span className="mode-card__index">C1</span>
                  <span className="mode-card__title">{t("challenge.forgetting")}</span>
                  <span className="mode-card__body">{t("home.challengeForgettingBody")}</span>
                  <span className="mode-card__chips">
                    <span className="chip">{t("home.challengeForgettingMeta")}</span>
                    <span className="chip">{t("home.challengeStart")}</span>
                  </span>
                  <span className="mode-card__arrow" aria-hidden="true">→</span>
                </Link>
              </div>
            </section>

            <section className="card quests-card">
              <h2 className="section-title" style={{ fontSize: 24 }}>{t("home.quests")}</h2>
              <div className="quest-row">
                <span className={`quest-check ${digitsToday >= 10 ? "quest-check--done" : ""}`}>{digitsToday >= 10 ? "✓" : ""}</span>
                {t("home.questDraw")}
                <span className="quest-count">{Math.min(digitsToday, 10)}/10</span>
              </div>
              <div className="quest-row">
                <span className={`quest-check ${quests.train ? "quest-check--done" : ""}`}>{quests.train ? "✓" : ""}</span>
                {t("home.questTrain")}
                <span className="quest-count">{quests.train ? "1/1" : "0/1"}</span>
              </div>
              <div className="quest-row">
                <span className={`quest-check ${quests.test ? "quest-check--done" : ""}`}>{quests.test ? "✓" : ""}</span>
                {t("home.questTest")}
                <span className="quest-count">{quests.test ? "1/1" : "0/1"}</span>
              </div>
            </section>
          </div>

          <aside className="app-col">
            <div className="card avatar-card">
              <img src={avatar} alt={t("common.avatar")} className="avatar-card__image" />
              <div>
                <h2 className="section-title" style={{ fontSize: 22, margin: 0 }}>{t("home.avatar")}</h2>
                <p className="caption">{t("home.avatarHint")}</p>
                <Link className="btn" href="/app/avatar" style={{ width: "fit-content" }}>{t("common.avatar")}</Link>
              </div>
            </div>

            <div className="card board-card">
              <h2 className="section-title" style={{ fontSize: 24 }}>{t("home.weekly")}</h2>
              {board.length === 0 ? <p className="caption">{t("home.noRounds")}</p> : null}
              {board.map((row, index) => (
                <div className={`board-row ${row.id === user.id ? "board-you" : ""}`} key={`${row.name}-${index}`}>
                  <span className="board-rank">{index + 1}</span>
                  <img className="board-avatar" src={avatarUrlFromConfig({ seed: row.avatar_seed ?? row.name })} alt="" />
                  <span className="board-name">{row.name}</span>
                  <span className="board-xp">{row.xp.toLocaleString("en-US")}</span>
                </div>
              ))}
              <Link className="text-link" href="/app/ranks" style={{ display: "inline-block", marginTop: 12, fontWeight: 800 }}>
                {t("home.fullRanks")}
              </Link>
            </div>

            <div className="card board-card">
              <h2 className="section-title" style={{ fontSize: 24 }}>{t("home.models")}</h2>
              {models.length === 0 ? <p className="caption">{t("home.noModels")}</p> : null}
              {models.map((run, index) => (
                <div className="board-row" key={run.id}>
                  <span className="board-rank">{index + 1}</span>
                  <img className="board-avatar" src={avatarUrlFromConfig({ seed: run.avatar_seed ?? run.user_name ?? run.name })} alt="" />
                  <span className="board-name">{run.user_name ?? run.name}</span>
                  <span className="board-xp">{Math.round(run.accuracy * 100)}%</span>
                </div>
              ))}
              <Link className="text-link" href="/app/ranks" style={{ display: "inline-block", marginTop: 12, fontWeight: 800 }}>
                {t("common.leaderboard")} →
              </Link>
            </div>
          </aside>
        </div>
      </div>

      {isKiosk ? <KioskReset /> : null}
    </main>
  );
}
