"use client";

import { useState } from "react";
import { localeNames, locales, type Locale } from "@/lib/i18n";

export default function LanguageGate() {
  const [busy, setBusy] = useState<Locale | null>(null);
  const [error, setError] = useState(false);

  async function choose(locale: Locale) {
    setBusy(locale);
    setError(false);
    try {
      const response = await fetch("/api/locale", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      if (!response.ok) throw new Error("locale");
      window.location.reload();
    } catch {
      setError(true);
      setBusy(null);
    }
  }

  return (
    <div className="language-gate" role="dialog" aria-modal="true" aria-labelledby="language-title">
      <div className="language-gate__card">
        <p className="label">GLYPH</p>
        <h1 id="language-title" className="language-gate__title">
          Choose your language
        </h1>
        <p className="language-gate__sub">اختر لغتك · Choisis ta langue</p>
        <div className="language-gate__options">
          {locales.map((locale) => (
            <button
              key={locale}
              type="button"
              className="language-gate__option"
              onClick={() => void choose(locale)}
              disabled={busy !== null}
              aria-busy={busy === locale}
              dir={locale === "ar" ? "rtl" : "ltr"}
            >
              <span className="language-gate__name">{localeNames[locale]}</span>
              <span className="language-gate__arrow" aria-hidden="true">{locale === "ar" ? "←" : "→"}</span>
            </button>
          ))}
        </div>
        {error ? <p className="auth-error">Could not save the language. Try again.</p> : null}
        <p className="language-gate__privacy">
          Your drawings train your model and may improve the public dataset. No account required.
          <br />
          Tes dessins entraînent ton modèle et peuvent améliorer le jeu de données public. Sans compte.
          <br />
          رسوماتك تدرّب نموذجك وقد تحسّن مجموعة البيانات العامة. دون حساب.
        </p>
      </div>
    </div>
  );
}
