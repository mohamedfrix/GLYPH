import Image from "next/image";
import Link from "next/link";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { getT } from "@/lib/i18n-server";

export const instant = false;

export default async function KioskPage() {
  const { t } = await getT();
  return (
    <main className="field field--yellow kiosk-page">
      <div className="kiosk-wrap">
        <header className="kiosk-top">
          <Image
            src="/brand/logo/svg/B2-lockup-horizontal-short-onlight.svg"
            alt="GLYPH"
            width={220}
            height={44}
            unoptimized
          />
          <LanguageSwitcher />
        </header>

        <div className="kiosk-hero">
          <div>
            <p className="label">{t("landing.kicker")}</p>
            <h1 className="display">{t("kiosk.title")}</h1>
            <p className="kiosk-sub">{t("kiosk.sub")}</p>
            <Link className="btn btn--primary kiosk-start" href="/start?kiosk=1">
              {t("kiosk.start")} →
            </Link>
          </div>
          <Image
            src="/brand/mascot/svg/B4-pose-hold-card.svg"
            alt="ORACLE"
            width={320}
            height={400}
            priority
            unoptimized
            className="kiosk-mascot"
          />
        </div>

        <div className="kiosk-steps">
          <div><span>01</span><strong>{t("kiosk.how1")}</strong></div>
          <div><span>02</span><strong>{t("kiosk.how2")}</strong></div>
          <div><span>03</span><strong>{t("kiosk.how3")}</strong></div>
        </div>

        <p className="kiosk-privacy">{t("kiosk.privacy")}</p>
        <Link className="kiosk-admin" href="/app">{t("kiosk.admin")} →</Link>
      </div>
    </main>
  );
}
