"use client";

import { useEffect } from "react";

const IDLE_MS = 3 * 60_000;

export default function KioskReset() {
  useEffect(() => {
    let timer = window.setTimeout(() => window.location.assign("/kiosk"), IDLE_MS);
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => window.location.assign("/kiosk"), IDLE_MS);
    };
    const events = ["pointerdown", "keydown", "touchstart", "wheel"] as const;
    events.forEach((event) => window.addEventListener(event, reset, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, reset));
    };
  }, []);

  return (
    <button
      type="button"
      className="kiosk-reset"
      onClick={() => window.location.assign("/kiosk")}
      aria-label="Reset kiosk session"
    >
      ↻ Kiosk
    </button>
  );
}
