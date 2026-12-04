import Link from "next/link";
import { getT } from "@/lib/i18n-server";

export const instant = false;

export default async function PrivacyPage() {
  const { t } = await getT();
  return (
    <main className="field field--lavender" style={{ minHeight: "100vh", padding: "24px 16px 60px" }}>
      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        <Link href="/" className="link"><span className="back-arrow" aria-hidden="true">←</span> {t("common.back")}</Link>
        <h1 className="display" style={{ fontSize: "clamp(40px, 7vw, 64px)", margin: "16px 0" }}>
          {t("privacy.title")}
        </h1>
        <div className="card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16, fontSize: 17, fontWeight: 600 }}>
          <p style={{ margin: 0 }}>{t("privacy.body")}</p>
          <p style={{ margin: 0 }}>{t("privacy.data")}</p>
          <p style={{ margin: 0 }}>{t("privacy.contact")}</p>
        </div>
      </div>
    </main>
  );
}
