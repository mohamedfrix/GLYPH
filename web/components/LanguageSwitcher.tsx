"use client";

import { useLocale, useT } from "@/components/I18nProvider";
import { localeNames, locales, type Locale } from "@/lib/i18n";

export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const current = useLocale();
  const t = useT();

  async function change(locale: Locale) {
    if (locale === current) return;
    const response = await fetch("/api/locale", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale }),
    });
    if (response.ok) window.location.reload();
  }

  return (
    <label className={`language-switch ${compact ? "language-switch--compact" : ""}`}>
      <span className="sr-only">{t("common.language")}</span>
      <select
        value={current}
        onChange={(event) => void change(event.target.value as Locale)}
        aria-label={t("language.switch")}
      >
        {locales.map((locale) => (
          <option key={locale} value={locale}>
            {localeNames[locale]}
          </option>
        ))}
      </select>
    </label>
  );
}
