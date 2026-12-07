import Link from "next/link";
import { connection } from "next/server";
import { getT } from "@/lib/i18n-server";
import { isRtl } from "@/lib/i18n";

export const instant = false;

export default async function ChallengesPage() {
  await connection();
  const { locale, t } = await getT();
  const dir = isRtl(locale) ? "rtl" : "ltr";

  return (
    <main className="field field--sky" dir={dir} lang={locale}>
      <div className="app-content" style={{ textAlign: dir === "rtl" ? "right" : "left" }}>
        <div className="app-greeting" style={{ textAlign: dir === "rtl" ? "right" : "left" }}>
          <p className="label">{t("home.challenges")}</p>
          <h1>{t("challenges.title")}</h1>
          <p>{t("challenges.sub")}</p>
        </div>

        <div className="mode-grid" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
          <Link
            href="/app/challenges/the-forgetting"
            className="mode-card mode-card--lavender"
            aria-label={t("challenge.forgetting")}
          >
            <span className="mode-card__index">C1</span>
            <span className="mode-card__title">{t("challenge.forgetting")}</span>
            <span className="mode-card__body">{t("challenges.forgettingBody")}</span>
            <span className="mode-card__chips">
              <span className="chip">{t("home.challengeForgettingMeta")}</span>
              <span className="chip">{t("challenges.new")}</span>
            </span>
            <span className="mode-card__arrow" aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
