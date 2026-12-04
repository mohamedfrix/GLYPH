import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { dbAll, dbOne } from "@/lib/db";
import { getT } from "@/lib/i18n-server";
import { readSession } from "@/lib/session";
import { getUserBySub } from "@/lib/users";

export const instant = false;

type Round = { id: string; accepted: number; bonus: number; finished_at: string | null };
type Submission = { id: string; label: number; key_28: string | null; status: string };

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { t } = await getT();
  const raw = await params;
  const id = decodeURIComponent(raw.id);

  const session = await readSession();
  if (!session) redirect("/start");
  const user = await getUserBySub(session.sub);
  if (!user) redirect("/start");

  const round = await dbOne<Round>(
    `SELECT * FROM round WHERE id = type::record($round) AND user = type::record($user) LIMIT 1;`,
    { round: id, user: user.id },
  );
  if (!round) notFound();

  const submissions = await dbAll<Submission>(
    `SELECT id, label, key_28, status FROM submission WHERE round = type::record($round) ORDER BY created_at ASC;`,
    { round: id },
  );

  const accepted = submissions.filter((row) => row.status === "accepted").length;
  const xp = accepted * 10 + (round.bonus ?? 0);

  return (
    <main className="field field--yellow result-page">
      <div className="result-wrap">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <Link href="/app" aria-label="GLYPH home">
            <Image src="/brand/logo/svg/B2-lockup-horizontal-short-onlight.svg" alt="GLYPH" width={190} height={38} unoptimized />
          </Link>
          <span className="label">{t("nav.play")}</span>
        </div>

        <div className="result-stamp stamp">
          <span className="display">{accepted >= 10 ? t("result.complete") : t("result.saved")}</span>
        </div>

        <div className="card card--hero" style={{ padding: 24 }}>
          <p className="label">{t("result.xp")}</p>
          <div className="result-xp">
            <span className="num">+{xp}</span>
            <span style={{ fontWeight: 700 }}>{t("result.accepted", { n: accepted })}</span>
          </div>
          <p className="caption" style={{ marginTop: 8 }}>{t("result.note")}</p>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
            <span className="label">{t("result.thisRound")}</span>
            <span className="caption">{t("result.acceptedCount", { n: accepted })}</span>
          </div>
          <div className="result-thumbs">
            {submissions.map((row) => (
              <div className="result-thumb" key={row.id} title={`${t("common.digit")} ${row.label}`}>
                {row.key_28 ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={row.key_28} alt={`${t("common.digit")} ${row.label}`} />
                ) : (
                  <span className="display" style={{ fontSize: 28 }}>{row.label}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {user.role === "guest" ? (
          <div className="card" style={{ padding: 18, background: "var(--field-lavender)" }}>
            <p style={{ margin: "0 0 10px", fontWeight: 700 }}>{t("result.guest", { xp })}</p>
            <Link className="btn btn--primary" href="/auth">{t("result.signIn")}</Link>
          </div>
        ) : null}

        <div className="row" style={{ gap: 10 }}>
          <Link className="btn btn--primary" href="/app/play">{t("result.playAgain")}</Link>
          <Link className="btn" href="/app">{t("result.home")}</Link>
          <Link className="btn" href="/app/trainer">{t("home.train")}</Link>
        </div>
      </div>
    </main>
  );
}
