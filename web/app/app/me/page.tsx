import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { avatarUrl } from "@/lib/avatar";
import { getT } from "@/lib/i18n-server";
import { readSession } from "@/lib/session";
import {
  getUserBestModel,
  getUserBySub,
  getUserDatasetCounts,
  getUserDigits,
  getUserRank,
} from "@/lib/users";

export const instant = false;

export default async function MePage() {
  await connection();
  const { t } = await getT();
  const session = await readSession();
  if (!session) redirect("/start");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/start");

  const [digits, counts, best, rank] = await Promise.all([
    getUserDigits(user.id),
    getUserDatasetCounts(user.id),
    getUserBestModel(user.id),
    getUserRank(user.xp),
  ]);
  const countMap = new Map(counts.map((row) => [row.label, row.n]));
  const level = Math.floor(user.xp / 300) + 1;

  return (
    <main className="field field--pink profile-page">
      <div className="profile-wrap">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <p className="label">{t("brand.tagline")}</p>
            <h1 className="display">{t("me.title")}</h1>
          </div>
          <LanguageSwitcher />
        </div>

        <section className="card profile-hero">
          <img src={avatarUrl(user)} alt="" className="profile-avatar" />
          <div className="profile-identity">
            <p className="label">{user.role === "guest" ? t("me.guest") : t("connect.title")}</p>
            <h2>{user.name}</h2>
            <p className="caption">{user.role === "guest" ? t("me.guestHint") : user.email}</p>
            <div className="profile-actions">
              <Link className="btn" href="/app/avatar">{t("me.avatar")}</Link>
              {user.role === "guest" ? <Link className="link" href="/auth">{t("me.signIn")}</Link> : null}
            </div>
          </div>
          <div className="profile-stats">
            <div className="profile-stat"><span>{t("common.digits")}</span><strong>{digits}</strong></div>
            <div className="profile-stat"><span>{t("common.xp")}</span><strong>{user.xp.toLocaleString("en-US")}</strong></div>
            <div className="profile-stat"><span>{t("common.level")}</span><strong>{level}</strong></div>
            <div className="profile-stat"><span>{t("common.streak")}</span><strong>{user.streak}d</strong></div>
            <div className="profile-stat"><span>{t("common.rank")}</span><strong>{rank > 0 ? `#${rank}` : "—"}</strong></div>
          </div>
        </section>

        <section className="card profile-dataset">
          <div className="row" style={{ justifyContent: "space-between", gap: 12 }}>
            <div>
              <p className="label">{t("me.dataset")}</p>
              <h2 className="section-title" style={{ fontSize: 28, margin: "2px 0 0" }}>
                {t("home.datasetCount", { count: digits })}
              </h2>
            </div>
            <Link className="btn btn--primary" href="/app/play">{t("common.play")} →</Link>
          </div>
          <div className="profile-dataset-grid">
            {Array.from({ length: 10 }, (_, digit) => (
              <div className="profile-dataset-cell" key={digit}>
                <span>{digit}</span>
                <strong>{countMap.get(digit) ?? 0}</strong>
              </div>
            ))}
          </div>
          <p className="caption" style={{ margin: 0 }}>{t("home.datasetHint")}</p>
        </section>

        <div className="profile-lower">
          <section className="card profile-model">
            <div className="row" style={{ justifyContent: "space-between", gap: 12 }}>
              <div>
                <p className="label">{t("me.model")}</p>
                <h2 className="section-title" style={{ fontSize: 26, margin: "2px 0 0" }}>
                  {best ? best.name : t("home.modelEmpty")}
                </h2>
              </div>
              {best ? <span className="chip">{best.preset}</span> : null}
            </div>
            {best ? (
              <>
                <div className="profile-model__score">{Math.round(best.accuracy * 100)}%</div>
                <p className="caption">
                  {t("home.modelBest", { accuracy: Math.round(best.accuracy * 100) })} ·{" "}
                  {best.params.toLocaleString("en-US")} {t("common.params")}
                </p>
                <p className="caption" style={{ margin: 0 }}>{t("models.ttlBody")}</p>
                <div className="profile-actions">
                  <Link className="btn btn--primary" href={`/app/models/${best.id}`}>
                    {t("modelCard.title")} →
                  </Link>
                  <Link className="btn" href="/app/trainer">{t("me.train")}</Link>
                </div>
              </>
            ) : (
              <Link className="btn btn--primary" href="/app/trainer">{t("me.train")} →</Link>
            )}
          </section>

          <section className="card profile-note">
            <p className="label">{t("home.quests")}</p>
            <p className="caption">{t("me.credits")}</p>
            <div className="profile-actions">
              <Link className="btn" href="/app/dex">{t("nav.dex")} →</Link>
              <Link className="btn" href="/app/ranks">{t("nav.ranks")} →</Link>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
