"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/I18nProvider";
import { challengeCopy } from "@/lib/challenge-copy";
import { isRtl } from "@/lib/i18n";
import { learnPlanQuery } from "@/lib/challenge-learn-plan";

type Plan = {
  digits: [number, number, number, number];
  oldPair: [number, number];
  newPair: [number, number];
  totalImages: number;
};

export default function TheForgettingSetupPage() {
  const locale = useLocale();
  const copy = challengeCopy(locale);
  const dir = isRtl(locale) ? "rtl" : "ltr";
  const router = useRouter();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const readQuery = plan ? learnPlanQuery(plan) : "";

  useEffect(() => {
    let cancelled = false;
    fetch("/api/challenges/the-forgetting/plan", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return;
        if (!data?.plan) throw new Error("plan");
        setPlan(data.plan);
      })
      .catch(() => {
        if (!cancelled) {
          setPlan({ digits: [0, 1, 2, 3], oldPair: [0, 1], newPair: [2, 3], totalImages: 80 });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function start() {
    if (!plan || starting) return;
    setStarting(true);
    try {
      // Starting a new challenge must not restore an old local run.
      localStorage.removeItem("glyph_forgetting_challenge_v2");
      sessionStorage.setItem("glyph_forgetting_pending_plan", JSON.stringify(plan));
      router.push("/app/challenges/the-forgetting/room");
    } catch {
      setError("Could not start the challenge.");
      setStarting(false);
    }
  }

  return (
    <main className="field field--lavender" dir={dir} lang={locale}>
      <div className="app-content" style={{ textAlign: dir === "rtl" ? "right" : "left" }}>
        <div className="challenge-hero" style={{ flexDirection: dir === "rtl" ? "row-reverse" : "row" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p className="label">{copy.setup.eyebrow}</p>
            <h1 style={{ fontSize: "clamp(40px, 10vw, 72px)", overflowWrap: "anywhere" }}>
              {copy.setup.title}
            </h1>
            <p style={{ maxWidth: 740 }}>{copy.setup.lede}</p>
          </div>
          <Image
            src="/brand/mascot/png/B4-pose-full-body-512.png"
            alt="ORACLE"
            width={190}
            height={190}
            className="challenge-hero__oracle"
            priority
          />
        </div>

        <div className="row" style={{ marginTop: 16, gap: 10, flexWrap: "wrap" }}>
          <Link className="btn" href={`/app/challenges/the-forgetting/learn/simple${readQuery}`}>
            {copy.setup.readSimple}
          </Link>
          <Link className="btn" href={`/app/challenges/the-forgetting/learn/academic${readQuery}`}>
            {copy.setup.readAcademic}
          </Link>
        </div>

        <div className="card" style={{ marginTop: 18 }}>
          <div className="row" style={{ justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <h2 className="section-title" style={{ margin: 0 }}>{copy.setup.digitsTitle}</h2>
            <span className="chip">{copy.setup.disjoint}</span>
          </div>

          <div dir="ltr" style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
            {(plan?.digits ?? [0, 1, 2, 3]).map((digit, index) => (
              <div
                key={`${digit}-${index}`}
                style={{
                  width: 92,
                  height: 112,
                  display: "grid",
                  placeItems: "center",
                  border: "var(--border)",
                  borderRadius: 16,
                  background: index < 2 ? "var(--field-yellow)" : "var(--paper)",
                  boxShadow: "var(--shadow)",
                }}
              >
                <span style={{ font: "800 58px/1 var(--font-display)" }}>{digit}</span>
              </div>
            ))}
          </div>
          {!plan ? <p className="caption">{copy.setup.loading}</p> : null}
          {error ? <p className="auth-error">{error}</p> : null}

          <div className="stat-grid" style={{ marginTop: 18 }}>
            <div className="stat-card">
              <p className="label">{copy.setup.lessonA}</p>
              <div className="stat-value" style={{ fontSize: 30 }}>
                {plan ? plan.oldPair.join(" / ") : "—"}
              </div>
              <div className="stat-delta">{copy.setup.perDigit}</div>
            </div>
            <div className="stat-card">
              <p className="label">{copy.setup.lessonB}</p>
              <div className="stat-value" style={{ fontSize: 30 }}>
                {plan ? plan.newPair.join(" / ") : "—"}
              </div>
              <div className="stat-delta">{copy.setup.perDigit}</div>
            </div>
            <div className="stat-card">
              <p className="label">{copy.setup.total}</p>
              <div className="stat-value" style={{ fontSize: 30 }}>80</div>
              <div className="stat-delta">{copy.setup.totalSplit}</div>
            </div>
          </div>

          <div className="card" style={{ marginTop: 18, background: "var(--paper-2)" }}>
            <p className="label" style={{ marginTop: 0 }}>{copy.setup.how}</p>
            <p style={{ margin: 0 }}>{copy.setup.howBody}</p>
            <p className="caption" style={{ marginBottom: 0 }}>{copy.setup.note}</p>
          </div>

          <div className="row" style={{ marginTop: 20, gap: 12, flexWrap: "wrap" }}>
            <button type="button" className="btn btn--primary" onClick={start} disabled={!plan || starting}>
              {copy.setup.start}
            </button>
            <Link className="btn" href="/app">
              {copy.setup.notNow}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
