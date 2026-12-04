"use client";

import { useState } from "react";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useLocale, useT } from "@/components/I18nProvider";

export default function ConnectAccount({
  isGuest,
  name,
  email,
  avatar,
}: {
  isGuest: boolean;
  name: string;
  email: string;
  avatar?: string;
}) {
  const t = useT();
  const locale = useLocale();
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [error, setError] = useState("");

  if (!isGuest) {
    return (
      <section className="card connect-card connect-card--done">
        <div className="connect-identity">
          {avatar ? <img src={avatar} alt="" className="connect-avatar" /> : null}
          <div>
            <span className="label">{t("connect.title")}</span>
            <strong>{name}</strong>
            <p className="caption">{email}</p>
          </div>
        </div>
        <span className="chip quest-check quest-check--done">✓ {t("connect.connected")}</span>
      </section>
    );
  }

  if (dismissed) return null;

  async function connect(credential: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      if (!response.ok) throw new Error("google");
      window.location.assign("/app");
    } catch {
      setError(t("auth.error"));
      setBusy(false);
    }
  }

  return (
    <section className="card connect-card">
      <div>
        <span className="label">{t("connect.title")}</span>
        <h2>{t("connect.heading")}</h2>
        <p className="caption">{t("connect.body")}</p>
      </div>
      {clientId ? (
        <div className={`google-wrap ${busy ? "is-busy" : ""}`}>
          <GoogleOAuthProvider clientId={clientId} locale={locale}>
            <GoogleLogin
              onSuccess={(response) => {
                if (response.credential) void connect(response.credential);
              }}
              onError={() => setError(t("auth.error"))}
              theme="outline"
              size="large"
              shape="pill"
              text="signin_with"
              logo_alignment="left"
              width={300}
            />
          </GoogleOAuthProvider>
        </div>
      ) : null}
      <div className="row">
        <button type="button" className="btn btn--ghost" onClick={() => setDismissed(true)}>
          {t("connect.keepGuest")}
        </button>
      </div>
      {error ? <p className="auth-error">{error}</p> : null}
    </section>
  );
}
