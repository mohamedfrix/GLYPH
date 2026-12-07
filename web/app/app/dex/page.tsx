import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n-server";
import { readSession } from "@/lib/session";
import { getUserBySub, getUserDatasetCounts, getUserDigits } from "@/lib/users";

export const instant = false;

export default async function DexPage() {
  await connection();
  const { t } = await getT();
  const session = await readSession();
  if (!session) redirect("/auth");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/auth");

  const [counts, total] = await Promise.all([
    getUserDatasetCounts(user.id),
    getUserDigits(user.id),
  ]);
  const countMap = new Map(counts.map((row) => [row.label, row.n]));
  const collected = Array.from({ length: 10 }).filter((_, digit) => (countMap.get(digit) ?? 0) > 0).length;
  const nextDigit = Array.from({ length: 10 }, (_, digit) => digit).find((digit) => (countMap.get(digit) ?? 0) === 0) ?? null;

  return (
    <main className="field dex-page">
      <div className="dex-wrap">
        <header className="dex-head">
          <div>
            <p className="label">GLYPH · {t("nav.dex")}</p>
            <h1 className="display">{t("dex.title")}</h1>
            <p className="auth-sub">{t("dex.sub")}</p>
          </div>
          <section className="card dex-progress" data-tour="dex-progress">
            <div className="dex-progress__top">
              <span className="label">{t("dex.progressLabel")}</span>
              <strong>{collected}/10</strong>
            </div>
            <div className="dex-progress__bar" aria-hidden="true">
              <span style={{ width: `${collected * 10}%` }} />
            </div>
            <p className="caption">{t("dex.total", { count: total })}</p>
          </section>
        </header>

        <div className="dex-grid" data-tour="dex-grid">
          {Array.from({ length: 10 }, (_, digit) => {
            const value = countMap.get(digit) ?? 0;
            const filled = value > 0;
            return (
              <article className={`dex-card ${filled ? "is-filled" : "is-locked"}`} key={digit}>
                <div className="dex-card__top">
                  <span className="dex-card__index">{String(digit).padStart(2, "0")}</span>
                  <span className={`chip ${filled ? "dex-chip--on" : ""}`}>
                    {filled ? t("dex.collected") : t("dex.locked")}
                  </span>
                </div>
                <div className="dex-card__art">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/digits/hand-${digit}-canvas-ink.svg`} alt="" />
                </div>
                <div className="dex-card__meta">
                  <strong>{value}</strong>
                  <span>{t("dex.drawings", { count: value })}</span>
                </div>
                <div className="dex-card__bar" aria-hidden="true">
                  <span style={{ width: `${Math.min(100, value * 10)}%` }} />
                </div>
              </article>
            );
          })}
        </div>

        <section className="card dex-cta" data-tour="dex-cta">
          <div>
            <p className="label">{t("dex.ctaLabel")}</p>
            <h2>{nextDigit === null ? t("dex.allCollected") : t("dex.next", { digit: nextDigit })}</h2>
            <p className="caption">{t("dex.ctaBody")}</p>
          </div>
          <div className="row">
            <Link className="btn btn--primary" href="/app/play">{t("dex.play")}</Link>
            <Link className="btn" href="/app/trainer">{t("nav.train")}</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
