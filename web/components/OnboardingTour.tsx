"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { driver, type Driver } from "driver.js";
import { useT } from "@/components/I18nProvider";
import {
  finishTour,
  readTourStage,
  TOUR_CHANGE_EVENT,
  writeTourStage,
  type TourStage,
} from "@/lib/onboarding";

type PopoverCopy = {
  title: string;
  description: string;
  side: "top" | "bottom" | "left" | "right";
};

export default function OnboardingTour() {
  const pathname = usePathname();
  const router = useRouter();
  const t = useT();
  const [mounted, setMounted] = useState(false);
  const [stage, setStage] = useState<TourStage>("welcome");

  useEffect(() => {
    setMounted(true);
    const sync = () => setStage(readTourStage());
    sync();
    window.addEventListener(TOUR_CHANGE_EVENT, sync);
    return () => window.removeEventListener(TOUR_CHANGE_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (stage === "welcome" || stage === "done" || stage === "play-pending") return;

    let tour: Driver | null = null;
    let steps: Array<{ element: string; scrollIntoView: boolean; popover: PopoverCopy & { doneBtnText?: string } }> = [];
    let page = "";

    const makeStep = (element: string, title: string, description: string, side: PopoverCopy["side"], doneBtnText?: string) => ({
      element,
      scrollIntoView: true,
      popover: { title, description, side, align: "center" as const, doneBtnText },
    });

    if (stage === "home-play") {
      page = "/app";
      steps = [makeStep('[data-tour="nav-play"]', t("tour.playTitle"), t("tour.playBody"), "top", t("tour.playCta"))];
    } else if (stage === "home-blitz") {
      page = "/app";
      steps = [makeStep('[data-tour="blitz"]', t("tour.blitzTitle"), t("tour.blitzBody"), "top", t("tour.blitzCta"))];
    } else if (stage === "home-trainer") {
      page = "/app";
      steps = [makeStep('[data-tour="nav-trainer"]', t("tour.trainerTitle"), t("tour.trainerBody"), "top", t("tour.done"))];
    } else if (stage === "trainer-data") {
      page = "/app/trainer";
      steps = [makeStep('[data-tour="trainer-starter"]', t("tour.trainerDataTitle"), t("tour.trainerDataBody"), "bottom", t("tour.trainerDataCta"))];
    } else if (stage === "trainer-model") {
      page = "/app/trainer";
      steps = [makeStep('[data-tour="trainer-advanced"]', t("tour.trainerModelTitle"), t("tour.trainerModelBody"), "bottom", t("tour.trainerModelCta"))];
    } else if (stage === "trainer-start") {
      page = "/app/trainer";
      steps = [makeStep('[data-tour="trainer-start"]', t("tour.trainerStartTitle"), t("tour.trainerStartBody"), "top", t("tour.trainerStartCta"))];
    } else if (stage === "trainer-result") {
      page = "/app/trainer";
      steps = [makeStep('[data-tour="trainer-result"]', t("tour.trainerResultTitle"), t("tour.trainerResultBody"), "bottom", t("tour.trainerResultCta"))];
    } else if (stage === "trainer-test") {
      page = "/app/trainer";
      steps = [makeStep('[data-tour="trainer-test"]', t("tour.trainerTestTitle"), t("tour.trainerTestBody"), "top", t("tour.trainerTestCta"))];
    } else if (stage === "trainer-save") {
      page = "/app/trainer";
      steps = [makeStep('[data-tour="trainer-save"]', t("tour.trainerSaveTitle"), t("tour.trainerSaveBody"), "top", t("tour.trainerSaveCta"))];
    } else if (stage === "trainer-publish") {
      page = "/app/trainer";
      steps = [makeStep('[data-tour="trainer-publish"]', t("tour.trainerPublishTitle"), t("tour.trainerPublishBody"), "top", t("tour.trainerPublishCta"))];
    } else if (stage === "avatar-preview") {
      page = "/app/avatar";
      steps = [makeStep('[data-tour="avatar-preview"]', t("tour.avatarPreviewTitle"), t("tour.avatarPreviewBody"), "bottom", t("tour.next"))];
    } else if (stage === "avatar-controls") {
      page = "/app/avatar";
      steps = [makeStep('[data-tour="avatar-controls"]', t("tour.avatarControlsTitle"), t("tour.avatarControlsBody"), "bottom", t("tour.next"))];
    } else if (stage === "avatar-accessories") {
      page = "/app/avatar";
      steps = [makeStep('[data-tour="avatar-accessories"]', t("tour.avatarAccessoriesTitle"), t("tour.avatarAccessoriesBody"), "bottom", t("tour.next"))];
    } else if (stage === "avatar-save") {
      page = "/app/avatar";
      steps = [makeStep('[data-tour="avatar-save"]', t("tour.avatarSaveTitle"), t("tour.avatarSaveBody"), "top", t("tour.avatarCta"))];
    } else if (stage === "dex-progress") {
      page = "/app/dex";
      steps = [makeStep('[data-tour="dex-progress"]', t("tour.dexProgressTitle"), t("tour.dexProgressBody"), "bottom", t("tour.next"))];
    } else if (stage === "dex-grid") {
      page = "/app/dex";
      steps = [makeStep('[data-tour="dex-grid"]', t("tour.dexGridTitle"), t("tour.dexGridBody"), "top", t("tour.next"))];
    } else if (stage === "dex-cta") {
      page = "/app/dex";
      steps = [makeStep('[data-tour="dex-cta"]', t("tour.dexCtaTitle"), t("tour.dexCtaBody"), "top", t("tour.dexCta"))];
    } else if (stage === "ranks-players") {
      page = "/app/ranks";
      steps = [makeStep('[data-tour="ranks-tab-players"]', t("tour.ranksPlayersTitle"), t("tour.ranksPlayersBody"), "bottom", t("tour.next"))];
    } else if (stage === "ranks-models") {
      page = "/app/ranks";
      steps = [makeStep('[data-tour="ranks-tab-models"]', t("tour.ranksModelsTitle"), t("tour.ranksModelsBody"), "bottom", t("tour.next"))];
    } else if (stage === "ranks-data") {
      page = "/app/ranks";
      steps = [makeStep('[data-tour="ranks-tab-data"]', t("tour.ranksDataTitle"), t("tour.ranksDataBody"), "bottom", t("tour.ranksCta"))];
    }

    if (!steps.length || pathname !== page) return;

    function finish() {
      finishTour();
      setStage("done");
      tour?.destroy();
    }

    function go(next: TourStage, href?: string) {
      writeTourStage(next);
      setStage(next);
      tour?.destroy();
      if (href) router.push(href);
    }

    function next() {
      if (!tour) return;
      if (stage === "home-play") {
        go("play-pending", "/app/play");
        return;
      }
      if (stage === "home-blitz") {
        go("home-trainer");
        return;
      }
      if (stage === "home-trainer") {
        go("trainer-data", "/app/trainer");
        return;
      }
      if (stage === "trainer-data") {
        writeTourStage("trainer-model");
        setStage("trainer-model");
        document.querySelector<HTMLButtonElement>('[data-tour="trainer-continue"]')?.click();
        tour.destroy();
        return;
      }
      if (stage === "trainer-model") {
        go("trainer-start");
        return;
      }
      if (stage === "trainer-start") {
        writeTourStage("trainer-training");
        setStage("trainer-training");
        document.querySelector<HTMLButtonElement>('[data-tour="trainer-start"]')?.click();
        tour.destroy();
        return;
      }
      if (stage === "trainer-result") {
        go("trainer-test");
        return;
      }
      if (stage === "trainer-test") {
        go("trainer-save");
        return;
      }
      if (stage === "trainer-save") {
        go("trainer-publish");
        return;
      }
      if (stage === "trainer-publish") {
        go("avatar-preview", "/app/avatar");
        return;
      }
      if (stage === "avatar-preview") {
        go("avatar-controls");
        return;
      }
      if (stage === "avatar-controls") {
        go("avatar-accessories");
        return;
      }
      if (stage === "avatar-accessories") {
        go("avatar-save");
        return;
      }
      if (stage === "avatar-save") {
        go("dex-progress", "/app/dex");
        return;
      }
      if (stage === "dex-progress") {
        go("dex-grid");
        return;
      }
      if (stage === "dex-grid") {
        go("dex-cta");
        return;
      }
      if (stage === "dex-cta") {
        go("ranks-players", "/app/ranks?tab=players");
        return;
      }
      if (stage === "ranks-players") {
        go("ranks-models", "/app/ranks?tab=models");
        return;
      }
      if (stage === "ranks-models") {
        go("ranks-data", "/app/ranks?tab=data");
        return;
      }
      if (stage === "ranks-data") {
        go("done");
      }
    }

    tour = driver({
      showProgress: true,
      progressText: "{{current}} / {{total}}",
      allowClose: true,
      overlayClickBehavior: "close",
      smoothScroll: true,
      stagePadding: 8,
      stageRadius: 12,
      popoverClass: "glyph-tour",
      waitForElement: 3000,
      showButtons: ["next", "close"],
      nextBtnText: t("tour.next"),
      doneBtnText: t("tour.done"),
      onCloseClick: finish,
      onNextClick: next,
      onPopoverRender: (popover) => {
        if (popover.footerButtons.querySelector(".tour-skip-inline")) return;
        const skip = document.createElement("button");
        skip.type = "button";
        skip.className = "tour-skip-inline";
        skip.dataset.tourSkip = "true";
        skip.textContent = t("tour.skip");
        skip.addEventListener("click", finish);
        popover.footerButtons.prepend(skip);
      },
      steps,
    });
    tour.drive();
    return () => tour?.destroy();
  }, [mounted, pathname, router, stage, t]);

  if (!mounted) return null;

  if (pathname === "/app" && stage === "welcome") {
    return (
      <div className="tour-welcome" role="dialog" aria-modal="true" aria-labelledby="tour-welcome-title">
        <div className="tour-welcome__card">
          <span className="label">{t("tour.eyebrow")}</span>
          <h2 id="tour-welcome-title">{t("tour.welcomeTitle")}</h2>
          <p>{t("tour.welcomeBody")}</p>
          <div className="tour-welcome__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                writeTourStage("home-play");
                setStage("home-play");
              }}
            >
              {t("tour.start")} →
            </button>
            <button type="button" className="btn" onClick={() => { finishTour(); setStage("done"); }}>
              {t("tour.skip")}
            </button>
          </div>
          <p className="caption">{t("tour.replayHint")}</p>
        </div>
      </div>
    );
  }

  return null;
}
