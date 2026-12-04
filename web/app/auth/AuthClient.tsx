"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useLocale, useT } from "@/components/I18nProvider";

export default function AuthClient() {
  const router = useRouter();
  const t = useT();
  const locale = useLocale();
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleCredential(credential: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      if (!response.ok) throw new Error("google");
      router.push("/app");
      router.refresh();
    } catch {
      setError(t("auth.error"));
    } finally {
      setBusy(false);
    }
  }

  async function joinAsGuest() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/guest", { method: "POST" });
      if (!response.ok) throw new Error("guest");
      router.push("/app");
      router.refresh();
    } catch {
      setError(t("auth.guestError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="field field--lavender auth-page">
      <div className="card card--hero auth-card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <Link href="/" className="auth-logo" aria-label="GLYPH home">
            <Image
              src="/brand/logo/svg/B2-lockup-horizontal-short-onlight.svg"
              alt="GLYPH"
              width={220}
              height={44}
              priority
              unoptimized
            />
          </Link>
          <LanguageSwitcher compact />
        </div>

        <h1>{t("auth.title")}</h1>
        <p className="auth-sub">{t("auth.sub")}</p>

        {clientId ? (
          <div className="google-wrap">
            <GoogleOAuthProvider clientId={clientId} locale={locale}>
              <GoogleLogin
                onSuccess={(response) => {
                  if (response.credential) void handleCredential(response.credential);
                }}
                onError={() => setError(t("auth.error"))}
                theme="outline"
                size="large"
                shape="pill"
                text="signin_with"
                logo_alignment="left"
                width={320}
              />
            </GoogleOAuthProvider>
          </div>
        ) : (
          <p className="auth-error">Google client ID is not configured.</p>
        )}

        <button className="link auth-guest" type="button" onClick={() => void joinAsGuest()} disabled={busy}>
          {t("auth.guest")} →
        </button>

        <p className="auth-note">{t("auth.privacy")}</p>
        {error ? <p className="auth-error">{error}</p> : null}
      </div>
    </main>
  );
}
