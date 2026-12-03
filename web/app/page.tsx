import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { readSession } from "@/lib/session";
import { getPlatformStats } from "@/lib/users";

const TARGET_PER_DIGIT = 200;

export const instant = false;

export default async function LandingPage() {
  await connection();

  let stats = { accepted: 0, players: 0, perLabel: [] as { label: number; n: number }[] };
  try {
    stats = await getPlatformStats();
  } catch {
    // The landing still works if the database is briefly unavailable.
  }

  const session = await readSession();
  const cta = session ? "/app" : "/auth";

  const counts = new Map(stats.perLabel.map((row) => [row.label, row.n]));
  const hungry = (stats.accepted === 0 ? [8, 3, 6] : Array.from({ length: 10 }, (_, label) => label))
    .map((label) => ({ label, n: counts.get(label) ?? 0 }))
    .sort((a, b) => a.n - b.n)
    .slice(0, 3);

  const ticker = [
    `LIVE · ${stats.accepted.toLocaleString("en-US")} digits accepted`,
    `${stats.players} players`,
    `hungry for ${hungry.map((item) => item.label).join(", ")}`,
    "Daily: italic",
    "Boss target: 3",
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
          <Link className="link" href="/app/ranks">
            Leaderboard
          </Link>
          <Link className="btn" href={cta} style={{ height: 48, padding: "0 18px" }}>
            {session ? "Play" : "Sign in"}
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
          <p className="label">Lab 8 · Deep Learning · ENSIA</p>
          <h1 className="display hero-title">
            Draw
            <br />
            the
            <br />
            machine
          </h1>
          <p className="hero-body">Draw digits. Beat the model. Build the dataset.</p>
          <div className="hero-actions">
            <Link className="btn btn--primary" href={cta}>
              Play a round →
            </Link>
            <Link className="link link--on-field" href="/app/ranks">
              See the leaderboard
            </Link>
          </div>
          <p className="caption">Two minutes. Your first round needs no account.</p>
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
          <span className="sticker">Feed the machine</span>
        </div>
      </section>

      <section className="steps" aria-label="How it works">
        <div className="card step-card">
          <span className="num">01</span>
          <h2>Draw</h2>
          <p>Ten digits, eight seconds each.</p>
        </div>
        <div className="card step-card">
          <span className="num">02</span>
          <h2>Get measured</h2>
          <p>A real CNN reads them after the round.</p>
        </div>
        <div className="card step-card">
          <span className="num">03</span>
          <h2>Feed the lab</h2>
          <p>Your digits train the Lab 8 model.</p>
        </div>
      </section>

      <section className="landing__lower">
        <div className="card lower-card">
          <h2>The dataset needs</h2>
          <p className="hunger-copy">Target {TARGET_PER_DIGIT} per digit. These are the three furthest behind.</p>
          {hungry.map((item) => (
            <div className="hunger-row" key={item.label}>
              <span className="hunger-digit">{item.label}</span>
              <div className="hunger-bar" aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => (
                  <span key={i} className={i < Math.round((item.n / TARGET_PER_DIGIT) * 10) ? "on" : ""} />
                ))}
              </div>
              <span className="needs">{Math.max(0, TARGET_PER_DIGIT - item.n)} more</span>
            </div>
          ))}
        </div>

        <div className="card lower-card">
          <h2>Latest from the wall</h2>
          <p className="hunger-copy">Hand-drawn digits from the lab. No names.</p>
          <div className="live-wall">
            {wall.map((digit, index) => (
              <div className="live-tile" key={`${digit}-${index}`} style={{ ["--tilt" as string]: `${index % 2 === 0 ? -1.5 : 1.5}deg` }}>
                <Image src={`/digits/hand-${digit}-ink.svg`} alt={`Hand-drawn ${digit}`} width={80} height={80} unoptimized />
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <span>GLYPH · LAB 8 · ENSIA</span>
        <span className="row" style={{ gap: 16 }}>
          <Link href="/auth">Privacy</Link>
          <a href="https://github.com" rel="noreferrer">
            GitHub
          </a>
        </span>
      </footer>
    </main>
  );
}
