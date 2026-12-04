import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { getT } from "@/lib/i18n-server";
import { readSession } from "@/lib/session";
import { getPlatformStats } from "@/lib/users";

export const instant = false;

export default async function LandingPage() {
  await connection();
  const { t } = await getT();
  const session = await readSession();

  let stats = { accepted: 0, players: 0, models: 0, perLabel: [] as { label: number; n: number }[] };
  try {
    stats = await getPlatformStats();
  } catch {
    // The landing still works if the database is briefly unavailable.
  }

  const cta = session ? "/app" : "/start";
  const ticker = [
    `${t("landing.live")} · ${t("landing.players", { count: stats.players })}`,
    t("landing.models", { count: stats.models }),
    t("landing.languages"),
  ].join(" · ");

  const wall = [7, 4, 9, 2, 6, 8, 3, 5, 1, 0];

  return (
    <main className="field field--yellow landing">
      <header className="site-header">
        <Link href="/" className="site-header__logo" aria-label="GLYPH home">
          <Image
            src="/brand/logo/svg/B2-lockup-horizontal-short-onlight.svg"
            alt="GLYPH"
            width={220}
            height={44}
            priority
            unoptimized
          />
        </Link>
        <nav className="site-nav" aria-label="Main">
          <LanguageSwitcher compact />
          <Link className="link" href="/app/ranks">
            {t("common.leaderboard")}
          </Link>
          <Link className="btn" href={cta} style={{ height: 48, padding: "0 18px" }}>
            {session ? t("common.play") : t("common.startPlaying")}
          </Link>
        </nav>
      </header>

      <div className="ticker" aria-hidden="true">
        <div className="ticker__track">
          <span>{ticker}</span>
          <span>{ticker}</span>
        </div>
      </div>

      <section className="landing__hero" aria-label="GLYPH">
        <div className="card card--hero hero-card">
          <p className="label">{t("landing.kicker")}</p>
          <h1 className="display hero-title">
            {t("landing.title1")}
            <br />
            {t("landing.title2")}
            <br />
            {t("landing.title3")}
          </h1>
          <p className="hero-body">{t("landing.body")}</p>
          <div className="hero-actions">
            <Link className="btn btn--primary" href={cta}>
              {t("landing.play")} →
            </Link>
            <Link className="link link--on-field" href="#how">
              {t("landing.see")}
            </Link>
          </div>
          <p className="caption">{t("landing.caption")}</p>
        </div>

        <div className="hero-art">
          <Image
            src="/brand/mascot/svg/B4-pose-hold-card.svg"
            alt="ORACLE holding a digit card"
            width={340}
            height={420}
            priority
            unoptimized
          />
          <span className="sticker">{t("landing.sticker")}</span>
        </div>
      </section>

      <section className="steps" id="how" aria-label={t("landing.see")}>
        <div className="card step-card">
          <span className="num">01</span>
          <h2>{t("landing.step1.title")}</h2>
          <p>{t("landing.step1.body")}</p>
        </div>
        <div className="card step-card">
          <span className="num">02</span>
          <h2>{t("landing.step2.title")}</h2>
          <p>{t("landing.step2.body")}</p>
        </div>
        <div className="card step-card">
          <span className="num">03</span>
          <h2>{t("landing.step3.title")}</h2>
          <p>{t("landing.step3.body")}</p>
        </div>
      </section>

      <section className="landing__lower">
        <div className="card lower-card">
          <Image
            src="/brand/mascot/svg/B4-expression-scanning.svg"
            alt=""
            width={96}
            height={96}
            unoptimized
            className="lower-mascot"
          />
          <h2>{t("landing.meet.title")}</h2>
          <p className="hunger-copy">{t("landing.meet.body")}</p>
          <Link className="btn btn--primary" href={cta} style={{ marginTop: 14, width: "fit-content" }}>
            {t("landing.play")} →
          </Link>
        </div>

        <div className="card lower-card">
          <h2>{t("landing.wall.title")}</h2>
          <p className="hunger-copy">{t("landing.wall.body")}</p>
          <div className="live-wall">
            {wall.map((digit, index) => (
              <div
                className="live-tile"
                key={`${digit}-${index}`}
                style={{ ["--tilt" as string]: `${index % 2 === 0 ? -1.5 : 1.5}deg` }}
              >
                <Image src={`/digits/hand-${digit}-ink.svg`} alt={`Hand-drawn ${digit}`} width={80} height={80} unoptimized />
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <span>{t("landing.footer")}</span>
        <span className="row" style={{ gap: 16 }}>
          <Link href="/auth">{t("common.signIn")}</Link>
          <Link href="/kiosk">{t("home.kiosk")}</Link>
        </span>
      </footer>
    </main>
  );
}
