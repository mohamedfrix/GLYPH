import Image from "next/image";
import katex from "katex";
import Link from "next/link";
import { challengeLearn, type LearnKind } from "@/lib/challenge-learn";
import { withLearnPlan, type LearnPlan } from "@/lib/challenge-learn-plan";
import { isRtl, type Locale } from "@/lib/i18n";

function ClassTile({ digit, old }: { digit: number; old?: boolean }) {
  return (
    <div
      style={{
        width: 78,
        height: 92,
        display: "grid",
        placeItems: "center",
        border: "var(--border)",
        borderRadius: 14,
        background: old ? "var(--paper-2)" : "var(--field-mint)",
        opacity: old ? 0.8 : 1,
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <span style={{ font: "800 42px/1 var(--font-display)" }}>{digit}</span>
    </div>
  );
}

function MathFormula({ latex }: { latex: string }) {
  const html = katex.renderToString(latex, {
    displayMode: true,
    throwOnError: false,
    output: "html",
  });
  return <div className="math-formula" dir="ltr" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function ChallengeLearn({
  kind,
  locale,
  plan,
}: {
  kind: LearnKind;
  locale: Locale;
  plan?: LearnPlan;
}) {
  const copy = challengeLearn(locale);
  const data = kind === "simple" ? copy.simple : copy.academic;
  const dir = isRtl(locale) ? "rtl" : "ltr";
  const align = { textAlign: dir === "rtl" ? "right" as const : "left" as const };
  const digits = plan?.digits ?? [0, 1, 2, 3];
  const t = (value: string) => withLearnPlan(value, plan);

  return (
    <main className="field field--lavender" dir={dir} lang={locale}>
      <div className="app-content" style={{ maxWidth: 900, ...align }}>
        <p className="label">{data.eyebrow}</p>

        <div className="row" style={{ gap: 8, marginBottom: 16 }}>
          <Link
            href="/app/challenges/the-forgetting/learn/simple"
            className={`chip ${kind === "simple" ? "chip--ink" : ""}`}
            style={{ textDecoration: "none" }}
          >
            {copy.tabs.simple}
          </Link>
          <Link
            href="/app/challenges/the-forgetting/learn/academic"
            className={`chip ${kind === "academic" ? "chip--ink" : ""}`}
            style={{ textDecoration: "none" }}
          >
            {copy.tabs.academic}
          </Link>
          <span className="chip">{copy.readingTime[kind]}</span>
        </div>

        <div className="learn-hero" style={{ flexDirection: dir === "rtl" ? "row-reverse" : "row" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ fontSize: "clamp(38px, 8vw, 60px)", lineHeight: 0.98, overflowWrap: "anywhere" }}>
              {data.title}
            </h1>
          </div>
          <Image
            src="/brand/mascot/png/B4-pose-hold-card-512.png"
            alt="ORACLE"
            width={130}
            height={130}
            className="learn-hero__oracle"
          />
        </div>

        {kind === "simple" ? (
          <>
            <p style={{ fontSize: 21, fontWeight: 700, maxWidth: 700 }}>{t(copy.simple.intro)}</p>

            <div className="card" style={{ marginTop: 18, background: "var(--field-lavender)" }}>
              <p className="label" style={{ marginTop: 0 }}>{copy.labels.oracle}</p>
              <p style={{ margin: 0, fontWeight: 700 }}>“{t(copy.simple.oracle)}”</p>
            </div>

            <div className="card" style={{ marginTop: 16, background: "var(--paper-2)" }}>
              <p className="label" style={{ marginTop: 0 }}>{copy.labels.classes}</p>
              <div dir="ltr" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <ClassTile digit={digits[0]} old />
                <ClassTile digit={digits[1]} old />
                <ClassTile digit={digits[2]} />
                <ClassTile digit={digits[3]} />
              </div>
              <p className="caption" style={{ marginBottom: 0 }}>
                {t(copy.labels.oldNew)}
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 18 }}>
              {copy.simple.sections.map((section) => (
                <section className="card" key={section.title} style={{ padding: 20 }}>
                  <h2 className="section-title" style={{ fontSize: 24, marginBottom: 8 }}>{section.title}</h2>
                  <p style={{ margin: 0 }}>{t(section.body)}</p>
                </section>
              ))}
            </div>

            <div className="card" style={{ marginTop: 18, background: "var(--field-yellow)" }}>
              <p className="label" style={{ marginTop: 0 }}>{copy.labels.takeaway}</p>
              <p style={{ margin: 0, fontWeight: 800, fontSize: 20 }}>{copy.simple.takeaway}</p>
            </div>

            <div className="row" style={{ gap: 12, flexWrap: "wrap", marginTop: 22 }}>
              <Link className="btn btn--primary" href="/app/challenges/the-forgetting/learn/academic">
                {copy.tabs.academic} →
              </Link>
              <Link className="btn" href="/app/challenges/the-forgetting">
                {copy.back}
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="card" style={{ marginTop: 16, background: "var(--paper-2)" }}>
              <p className="label" style={{ marginTop: 0 }}>{copy.labels.abstract}</p>
              <p style={{ margin: 0 }}>{t(copy.academic.abstract)}</p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 18 }}>
              {copy.academic.sections.map((section) => (
                <section className="card" key={section.title} style={{ padding: 20 }}>
                  <h2 className="section-title" style={{ fontSize: 24, marginBottom: 8 }}>{section.title}</h2>
                  <p style={{ margin: 0 }}>{t(section.body)}</p>
                </section>
              ))}
            </div>

            <section style={{ marginTop: 22 }}>
              <h2 className="section-title" style={{ fontSize: 26 }}>{copy.labels.formal}</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {copy.academic.formulas.map((formula) => (
                  <div className="card" key={formula.label} style={{ padding: 18 }}>
                    <p className="label" style={{ marginTop: 0 }}>{formula.label}</p>
                    <MathFormula latex={formula.latex} />
                    <p className="caption" style={{ marginBottom: 0 }}>{formula.meaning}</p>
                  </div>
                ))}
              </div>
            </section>

            <section style={{ marginTop: 22 }}>
              <h2 className="section-title" style={{ fontSize: 26 }}>{copy.academic.resultsTitle}</h2>
              <div className="stat-grid learn-results">
                {copy.academic.results.map((result, index) => (
                  <div
                    key={`${result.digit}-${index}`}
                    className="stat-card"
                    style={{ background: result.old ? "var(--paper-2)" : "var(--field-mint)" }}
                  >
                    <p className="label">{result.label}</p>
                    <div className="stat-value" style={{ fontSize: 36 }}>{digits[index] ?? result.digit}</div>
                    <div className="stat-delta" style={{ color: "var(--ink-soft)" }}>{result.score}</div>
                  </div>
                ))}
              </div>
              <p className="caption">{copy.academic.resultsNote}</p>
            </section>

            <section style={{ marginTop: 22 }}>
              <h2 className="section-title" style={{ fontSize: 26 }}>{copy.academic.refsTitle}</h2>
              <div className="card" style={{ padding: 18 }}>
                <ol style={{ margin: 0, paddingInlineStart: 22, display: "flex", flexDirection: "column", gap: 10 }}>
                  {copy.references.map((reference) => (
                    <li key={reference.url} style={{ fontSize: 14, lineHeight: 1.5 }}>
                      <a href={reference.url} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>
                        {reference.label}
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            </section>

            <div className="row" style={{ gap: 12, flexWrap: "wrap", marginTop: 22 }}>
              <Link className="btn" href="/app/challenges/the-forgetting/learn/simple">
                {copy.tabs.simple} ←
              </Link>
              <Link className="btn btn--primary" href="/app/challenges/the-forgetting">
                {copy.back}
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
