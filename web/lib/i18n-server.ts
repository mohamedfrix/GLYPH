import { cookies } from "next/headers";
import { messagesFor, isLocale, LOCALE_COOKIE, translate, type Locale } from "@/lib/i18n";

export async function readLocaleCookie(): Promise<Locale | null> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : null;
}

export async function getLocale(): Promise<Locale> {
  return (await readLocaleCookie()) ?? "en";
}

export async function getT(): Promise<{
  locale: Locale;
  t: (key: string, vars?: Record<string, string | number>) => string;
}> {
  const locale = await getLocale();
  return {
    locale,
    t: (key, vars) => translate(locale, key, vars),
  };
}

export async function getDictionary(): Promise<{
  locale: Locale;
  messages: Record<string, string>;
}> {
  const locale = await getLocale();
  return { locale, messages: messagesFor(locale) };
}
