"use client";

import { useRouter } from "next/navigation";
import { useT } from "@/components/I18nProvider";
import { resetTour } from "@/lib/onboarding";

export default function TourReplayButton() {
  const t = useT();
  const router = useRouter();

  return (
    <button
      type="button"
      className="tour-replay"
      onClick={() => {
        resetTour();
        router.push("/app");
      }}
    >
      <span aria-hidden="true">?</span>
      {t("tour.replay")}
    </button>
  );
}
