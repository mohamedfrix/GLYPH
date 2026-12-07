export const TOUR_STORAGE_KEY = "glyph_onboarding_v1";
export const TOUR_CHANGE_EVENT = "glyph-tour-change";

export type TourStage =
  | "welcome"
  | "home-play"
  | "play-pending"
  | "home-blitz"
  | "home-trainer"
  | "trainer-data"
  | "trainer-model"
  | "trainer-start"
  | "trainer-training"
  | "trainer-result"
  | "trainer-test"
  | "trainer-save"
  | "trainer-publish"
  | "avatar-preview"
  | "avatar-controls"
  | "avatar-accessories"
  | "avatar-save"
  | "dex-progress"
  | "dex-grid"
  | "dex-cta"
  | "ranks-players"
  | "ranks-models"
  | "ranks-data"
  | "done";

const stages: TourStage[] = [
  "welcome",
  "home-play",
  "play-pending",
  "home-blitz",
  "home-trainer",
  "trainer-data",
  "trainer-model",
  "trainer-start",
  "trainer-training",
  "trainer-result",
  "trainer-test",
  "trainer-save",
  "trainer-publish",
  "avatar-preview",
  "avatar-controls",
  "avatar-accessories",
  "avatar-save",
  "dex-progress",
  "dex-grid",
  "dex-cta",
  "ranks-players",
  "ranks-models",
  "ranks-data",
  "done",
];

export function readTourStage(): TourStage {
  if (typeof window === "undefined") return "welcome";
  try {
    const value = window.localStorage.getItem(TOUR_STORAGE_KEY);
    return stages.includes(value as TourStage) ? (value as TourStage) : "welcome";
  } catch {
    return "welcome";
  }
}

export function writeTourStage(stage: TourStage): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TOUR_STORAGE_KEY, stage);
    window.dispatchEvent(new Event(TOUR_CHANGE_EVENT));
  } catch {
    // Private browsing can disable storage; the tour still works for this page.
  }
}

export function finishTour(): void {
  writeTourStage("done");
}

export function resetTour(): void {
  writeTourStage("welcome");
}

/** Called after the first successful digit submission in a play round. */
export function markTourRoundPlayed(): void {
  const stage = readTourStage();
  if (stage === "play-pending" || stage === "home-play") {
    writeTourStage("home-blitz");
  }
}

export function isBlitzUnlocked(stage: TourStage): boolean {
  return stage !== "welcome" && stage !== "home-play" && stage !== "play-pending";
}

/** Called when training reaches the result screen. */
export function markTrainerResultsReady(): void {
  if (readTourStage() === "trainer-training" || readTourStage() === "trainer-start") {
    writeTourStage("trainer-result");
  }
}
