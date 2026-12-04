"use client";

import { createContext, useContext, useMemo } from "react";
import { translate, type Locale } from "@/lib/i18n";

const I18nContext = createContext<{ locale: Locale }>({ locale: "en" });

export function I18nProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return <I18nContext.Provider value={{ locale }}>{children}</I18nContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(I18nContext).locale;
}

export function useT() {
  const { locale } = useContext(I18nContext);
  return useMemo(
    () => (key: string, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale],
  );
}
