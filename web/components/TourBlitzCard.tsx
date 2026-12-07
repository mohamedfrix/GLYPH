"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useT } from "@/components/I18nProvider";
import {
  isBlitzUnlocked,
  readTourStage,
  TOUR_CHANGE_EVENT,
  type TourStage,
} from "@/lib/onboarding";

export default function TourBlitzCard() {
  const t = useT();
  const [stage, setStage] = useState<TourStage>("welcome");

  useEffect(() => {
    const sync = () => setStage(readTourStage());
    sync();
    window.addEventListener(TOUR_CHANGE_EVENT, sync);
    return () => window.removeEventListener(TOUR_CHANGE_EVENT, sync);
  }, []);

  if (!isBlitzUnlocked(stage)) {
    return (
      <div className="mode-card mode-card--peach mode-card--disabled" data-tour="blitz" aria-disabled="true">
        <span className="mode-card__index">04</span>
        <span className="mode-card__title">{t("home.blitz")}</span>
        <span className="mode-card__body">{t("home.blitzBody")}</span>
        <span className="mode-card__chips"><span className="chip">{t("tour.lockedBlitz")}</span></span>
      </div>
    );
  }

  return (
    <Link href="/app/blitz" className="mode-card mode-card--peach" aria-label={t("home.blitz")} data-tour="blitz">
      <span className="mode-card__index">04</span>
      <span className="mode-card__title">{t("home.blitz")}</span>
      <span className="mode-card__body">{t("home.blitzBody")}</span>
      <span className="mode-card__chips"><span className="chip">{t("home.blitzChip")}</span></span>
      <span className="mode-card__arrow" aria-hidden="true">→</span>
    </Link>
  );
}
