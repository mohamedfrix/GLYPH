import Link from "next/link";
import { getT } from "@/lib/i18n-server";

export const instant = false;

export default async function NotFound() {
  const { t } = await getT();
  return (
    <main className="field field--yellow" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20 }}>
      <div className="card" style={{ padding: 28, maxWidth: 480, textAlign: "center" }}>
        <p className="label">404</p>
        <h1 className="display" style={{ fontSize: 64, margin: "8px 0" }}>ORACLE is lost</h1>
        <p className="auth-sub">This page is not in the dataset.</p>
        <Link className="btn btn--primary" href="/app">{t("result.home")}</Link>
      </div>
    </main>
  );
}
