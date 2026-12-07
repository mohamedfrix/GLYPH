import type { Metadata } from "next";
import {
  Archivo,
  Archivo_Black,
  Cairo,
  Caveat,
  IBM_Plex_Sans_Arabic,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import "katex/dist/katex.min.css";
import "driver.js/dist/driver.css";
import { I18nProvider } from "@/components/I18nProvider";
import LanguageGate from "@/components/LanguageGate";
import { getLocale, readLocaleCookie } from "@/lib/i18n-server";
import { isRtl } from "@/lib/i18n";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-archivo",
  display: "swap",
});

const archivoBlack = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-archivo-black",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-jetbrains",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-caveat",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "GLYPH — teach the machine",
  description:
    "Draw digits, train a tiny AI in your browser, and watch ORACLE learn. A public AI arcade for the browser.",
  icons: {
    icon: "/brand/app-icon/B2-appicon-32.png",
    apple: "/brand/app-icon/B2-appicon-192.png",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const hasLocale = Boolean(await readLocaleCookie());
  const dir = isRtl(locale) ? "rtl" : "ltr";

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${archivo.variable} ${archivoBlack.variable} ${jetbrains.variable} ${caveat.variable} ${cairo.variable} ${plexArabic.variable}`}
    >
      <body>
        <I18nProvider locale={locale}>
          {children}
          {!hasLocale ? <LanguageGate /> : null}
        </I18nProvider>
      </body>
    </html>
  );
}
