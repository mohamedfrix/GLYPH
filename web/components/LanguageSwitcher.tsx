"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useT } from "@/components/I18nProvider";
import { localeNames, locales, type Locale } from "@/lib/i18n";

export default function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const current = useLocale();
  const t = useT();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function close(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function keydown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", keydown);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", keydown);
    };
  }, [open]);

  async function change(locale: Locale) {
    if (locale === current) {
      setOpen(false);
      return;
    }
    const response = await fetch("/api/locale", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale }),
    });
    if (response.ok) window.location.reload();
  }

  return (
    <div className={`language-switch ${compact ? "language-switch--compact" : ""}`} ref={rootRef}>
      <button
        type="button"
        className="language-switch__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("language.switch")}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="language-switch__current">{localeNames[current]}</span>
        <span className="language-switch__chevron" aria-hidden="true">▾</span>
      </button>
      {open ? (
        <div className="language-switch__menu" role="listbox" aria-label={t("common.language")}>
          {locales.map((locale) => (
            <button
              key={locale}
              type="button"
              role="option"
              aria-selected={locale === current}
              className={`language-switch__option ${locale === current ? "is-active" : ""}`}
              onClick={() => void change(locale)}
            >
              <span>{localeNames[locale]}</span>
              {locale === current ? <span aria-hidden="true">✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
