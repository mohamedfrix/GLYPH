import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import { readSession } from "@/lib/session";
import {
  getLeaderboard,
  getPlatformStats,
  getUserBySub,
  getUserDigits,
  getUserDigitsToday,
  getUserRank,
} from "@/lib/users";

const TARGET_PER_DIGIT = 200;

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "G"
  );
}

export const instant = false;

export default async function HomePage() {
  await connection();

  const session = await readSession();
  if (!session) redirect("/auth");

  const user = await getUserBySub(session.sub);
  if (!user) redirect("/auth");

  const [digits, digitsToday, rank, stats, board] = await Promise.all([
    getUserDigits(user.id),
    getUserDigitsToday(user.id),
    user.role === "player" ? getUserRank(user.xp) : Promise.resolve(null),
    getPlatformStats(),
    getLeaderboard(3),
  ]);

  const counts = new Map(stats.perLabel.map((row) => [row.label, row.n]));
  const hunger = Array.from({ length: 10 }, (_, label) => ({
    label,
    n: counts.get(label) ?? 0,
  }))
    .sort((a, b) => a.n - b.n)
    .slice(0, 3);

  const firstName = user.name.split(" ")[0] || "player";
  const isGuest = user.role === "guest";
  const liveRank = rank && rank > 0 ? `#${rank}` : "—";

  return (
    <main className="field">
      <header className="app-topbar">
        <Link href="/app" className="app-topbar__logo" aria-label="GLYPH home">
          <Image
            src="/brand/logo/svg/B2-lockup-horizontal-short-onlight.svg"
            alt="GLYPH"
            width={180}
            height={36}
            unoptimized
          />
        </Link>
        <span className="app-topbar__spacer" />
        <span className="app-topbar__streak" title="Day streak">
          <Image src="/icons/flame.svg" alt="" width={18} height={18} unoptimized />
          {user.streak}
        </span>
        <span className="app-topbar__avatar" aria-label={user.name}>
          {user.avatar_url ? (
            <Image src={user.avatar_url} alt="" width={44} height={44} unoptimized />
          ) : (
            initials(user.name)
          )}
        </span>
      </header>

      <div className="app-content">
        <div className="app-greeting">
          <h1>Hi, {firstName}</h1>
          <p>
            {isGuest
              ? "Guest round. Sign in to keep your XP and join a group."
              : user.streak > 0
                ? `Day ${user.streak} of your streak. Today’s Daily is italic.`
                : "Draw today to start a streak. Today’s Daily is italic."}
          </p>
        </div>

        <div className="stat-grid">
          <div className="stat-card">
            <p className="label">Digits</p>
            <div className="stat-value">{digits.toLocaleString("en-US")}</div>
            <div className="stat-delta">+{digitsToday} today</div>
          </div>
          <div className="stat-card">
            <p className="label">XP</p>
            <div className="stat-value">{user.xp.toLocaleString("en-US")}</div>
            <div className="stat-delta">Level {Math.floor(user.xp / 300) + 1}</div>
          </div>
          <div className="stat-card">
            <p className="label">Streak</p>
            <div className="stat-value">{user.streak}d</div>
            <div className="stat-delta">{user.streak > 0 ? "Keep it alive" : "Start today"}</div>
          </div>
          <div className="stat-card">
            <p className="label">Rank</p>
            <div className="stat-value">{liveRank}</div>
            <div className="stat-delta">{isGuest ? "Sign in to rank" : "This week"}</div>
          </div>
        </div>

        <div className="app-columns">
          <div className="app-col">
            <section>
              <h2 className="section-title">Play</h2>
              <div className="mode-grid">
                <Link href="/app/play" className="mode-card mode-card--yellow" aria-label="Play Classic">
                  <span className="mode-card__index">01</span>
                  <span className="mode-card__title">Classic</span>
                  <span className="mode-card__body">Ten digits, one of each. 8 s per digit.</span>
                  <span className="mode-card__arrow" aria-hidden="true">→</span>
                </Link>

                <div className="mode-card mode-card--mint mode-card--disabled" aria-disabled="true">
                  <span className="mode-card__index">02</span>
                  <span className="mode-card__title">Daily style</span>
                  <span className="mode-card__body">Italic day. Counts double.</span>
                  <span className="mode-card__chips">
                    <span className="chip">Soon</span>
                  </span>
                </div>

                <div className="mode-card mode-card--lavender mode-card--disabled" aria-disabled="true">
                  <span className="mode-card__index">03</span>
                  <span className="mode-card__title">Fool the model</span>
                  <span className="mode-card__body">Draw a 3 ORACLE won’t call a 3.</span>
                  <span className="mode-card__chips">
                    <span className="chip">Soon</span>
                  </span>
                </div>

                <div className="mode-card mode-card--peach mode-card--disabled" aria-disabled="true">
                  <span className="mode-card__index">04</span>
                  <span className="mode-card__title">Blitz</span>
                  <span className="mode-card__body">30 seconds, as many digits as you can.</span>
                  <span className="mode-card__chips">
                    <span className="chip">Soon</span>
                  </span>
                </div>
              </div>
            </section>

            <section className="card hunger-card">
              <h2 className="section-title" style={{ fontSize: 24 }}>The dataset is hungry for</h2>
              {hunger.map((item) => (
                <div className="hunger-row" key={item.label}>
                  <span className="hunger-digit">{item.label}</span>
                  <div className="bar" aria-hidden="true">
                    <span style={{ width: `${Math.min(100, (item.n / TARGET_PER_DIGIT) * 100)}%` }} />
                  </div>
                  <span className="needs">{Math.max(0, TARGET_PER_DIGIT - item.n)} more</span>
                </div>
              ))}
            </section>

            <section className="card quests-card">
              <h2 className="section-title" style={{ fontSize: 24 }}>Quests</h2>
              <div className="quest-row">
                <span className={`quest-check ${digitsToday >= 10 ? "quest-check--done" : ""}`}>
                  {digitsToday >= 10 ? "✓" : ""}
                </span>
                Draw 10 digits today
                <span className="quest-count">{Math.min(digitsToday, 10)}/10</span>
              </div>
              <div className="quest-row">
                <span className="quest-check" />
                Play today’s Daily Style
                <span className="quest-count">0/1</span>
              </div>
              <div className="quest-row">
                <span className="quest-check" />
                Fool ORACLE once
                <span className="quest-count">0/1</span>
              </div>
            </section>

            {user.group_code ? (
              <Link className="group-row" href="/app/ranks">
                <span>Group {user.group_code.toUpperCase()}</span>
                <span style={{ marginLeft: "auto" }}>This week →</span>
              </Link>
            ) : (
              <Link className="group-row" href={isGuest ? "/auth" : "/app/me"}>
                <span>{isGuest ? "Guest · sign in to join a group" : "No group yet"}</span>
                <span style={{ marginLeft: "auto" }}>{isGuest ? "Sign in →" : "Fix in profile →"}</span>
              </Link>
            )}
          </div>

          <aside className="app-col">
            <div className="card board-card">
              <h2 className="section-title" style={{ fontSize: 24 }}>This week</h2>
              {board.length === 0 ? (
                <p className="caption">No rounds yet. Be the first.</p>
              ) : (
                board.map((row, index) => (
                  <div className="board-row" key={`${row.name}-${index}`}>
                    <span className="board-rank">{index + 1}</span>
                    <span className="board-name">{row.name}</span>
                    <span className="board-xp">{row.xp.toLocaleString("en-US")}</span>
                  </div>
                ))
              )}
              <div className="board-you">
                <span className="board-name">{user.name} (you)</span>
                <span className="board-xp">{user.xp.toLocaleString("en-US")} XP</span>
              </div>
              <Link className="text-link" href="/app/ranks" style={{ display: "inline-block", marginTop: 12, fontWeight: 700 }}>
                Full leaderboard →
              </Link>
            </div>
          </aside>
        </div>
      </div>

      <BottomNav />
    </main>
  );
}
