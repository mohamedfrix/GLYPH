import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { avatarUrl } from "@/lib/avatar";
import { getT } from "@/lib/i18n-server";
import { readSession } from "@/lib/session";
import { getUserBestModel, getUserBySub, getUserDatasetCounts, getUserDigits } from "@/lib/users";

export const instant = false;

export default async function MePage() {
  await connection();
  const { t } = await getT();
  const session = await readSession();
  if (!session) redirect("/start");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/start");

  const [digits, counts, best] = await Promise.all([
    getUserDigits(user.id),
    getUserDatasetCounts(user.id),
    getUserBestModel(user.id),
  ]);
  const countMap = new Map(counts.map((row) => [row.label, row.n]));

  return (
    <main className="field field--pink" style={{ minHeight: "100vh", paddingBottom: 120 }}>
      <AppHeader name={user.name} streak={user.streak} avatar={avatarUrl(user)} />
      <div className="profile-wrap">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h1 className="display">{t("me.title")}</h1>
          <LanguageSwitcher />
        </div>
        <div className="profile-grid">
          <section className="card profile-card">
            <img src={avatarUrl(user)} alt="" className="profile-avatar" />
            <h2>{user.name}</h2>
            <p className="caption">{user.role === "guest" ? t("me.guest") : user.email}</p>
            <Link className="btn" href="/app/avatar">{t("me.avatar")}</Link>
            {user.role === "guest" ? <Link className="link" href="/auth">{t("me.signIn")}</Link> : null}
          </section>
          <section className="card profile-card">
            <p className="label">{t("me.dataset")}</p>
            <p className="profile-big">{digits}</p>
            <div className="dataset-mini-grid">
              {Array.from({ length: 10 }, (_, digit) => (
                <div className="dataset-mini" key={digit}>
                  <span>{digit}</span>
                  <strong>{countMap.get(digit) ?? 0}</strong>
                </div>
              ))}
            </div>
          </section>
          <section className="card profile-card">
            <p className="label">{t("me.model")}</p>
            {best ? (
              <>
                <p className="profile-big">{Math.round(best.accuracy * 100)}%</p>
                <p className="caption">{best.name} · {best.params.toLocaleString("en-US")} {t("common.params")}</p>
              </>
            ) : (
              <p className="caption">{t("home.modelEmpty")}</p>
            )}
            <Link className="btn btn--primary" href="/app/trainer">{t("me.train")}</Link>
          </section>
        </div>
        <p className="caption" style={{ marginTop: 18 }}>{t("me.credits")}</p>
      </div>
      <BottomNav />
    </main>
  );
}
