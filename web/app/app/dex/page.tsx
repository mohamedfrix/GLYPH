import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import BottomNav from "@/components/BottomNav";
import { avatarUrl } from "@/lib/avatar";
import { getT } from "@/lib/i18n-server";
import { readSession } from "@/lib/session";
import { getUserBySub, getUserDatasetCounts } from "@/lib/users";

export const instant = false;

export default async function DexPage() {
  await connection();
  const { t } = await getT();
  const session = await readSession();
  if (!session) redirect("/start");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/start");
  const counts = await getUserDatasetCounts(user.id);
  const countMap = new Map(counts.map((row) => [row.label, row.n]));
  const collected = Array.from({ length: 10 }).filter((_, digit) => (countMap.get(digit) ?? 0) > 0).length;

  return (
    <main className="field" style={{ minHeight: "100vh", paddingBottom: 120 }}>
      <AppHeader name={user.name} streak={user.streak} avatar={avatarUrl(user)} />
      <div className="placeholder">
        <h1>{t("dex.title")}</h1>
        <p className="auth-sub">{t("dex.sub")} · {t("dex.count", { count: collected })}</p>
        <div className="dex-grid">
          {Array.from({ length: 10 }, (_, digit) => {
            const value = countMap.get(digit) ?? 0;
            return (
              <div className={`dex-cell ${value > 0 ? "is-filled" : ""}`} key={digit}>
                <span>{digit}</span>
                <strong>{value}</strong>
              </div>
            );
          })}
        </div>
        <div className="row" style={{ marginTop: 18 }}>
          <Link className="btn btn--primary" href="/app/play">{t("dex.play")}</Link>
          <Link className="btn" href="/app/trainer">{t("nav.train")}</Link>
        </div>
      </div>
      <BottomNav />
    </main>
  );
}
