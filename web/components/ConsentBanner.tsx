"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useT } from "@/components/I18nProvider";

const CONSENT_EVENT = "glyph-consent";

function subscribe(callback: () => void) {
  window.addEventListener(CONSENT_EVENT, callback);
  return () => window.removeEventListener(CONSENT_EVENT, callback);
}

function snapshot() {
  return document.cookie.split("; ").some((item) => item.startsWith("glyph_consent=v1"));
}

export default function ConsentBanner() {
  const t = useT();
  const accepted = useSyncExternalStore(subscribe, snapshot, () => true);

  function accept() {
    document.cookie = "glyph_consent=v1; path=/; max-age=31536000; samesite=lax";
    window.dispatchEvent(new Event(CONSENT_EVENT));
  }

  if (accepted) return null;

  return (
    <div className="consent-banner" role="status">
      <p>{t("consent.text")}</p>
      <div className="consent-banner__actions">
        <Link className="link" href="/privacy">{t("consent.privacy")}</Link>
        <button className="btn" type="button" onClick={accept}>{t("consent.ok")}</button>
      </div>
    </div>
  );
}
