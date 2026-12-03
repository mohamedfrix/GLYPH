import type { Metadata } from "next";
import { Archivo, Archivo_Black, Caveat, JetBrains_Mono } from "next/font/google";
import "./globals.css";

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

export const metadata: Metadata = {
  title: "GLYPH — draw digits, beat the model",
  description:
    "A drawing arcade for the ENSIA Deep Learning Lab 8. Draw digits, beat ORACLE, and build the dataset.",
  icons: {
    icon: "/brand/app-icon/B2-appicon-32.png",
    apple: "/brand/app-icon/B2-appicon-192.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${archivoBlack.variable} ${jetbrains.variable} ${caveat.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
