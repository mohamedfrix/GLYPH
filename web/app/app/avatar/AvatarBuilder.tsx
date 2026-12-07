"use client";

import { useMemo, useState } from "react";
import { useT } from "@/components/I18nProvider";
import {
  AVATAR_COLORS,
  AVATAR_DEFAULTS,
  AVATAR_GLASSES,
  AVATAR_OUTFITS,
  AVATAR_TOPS,
  type AvatarConfig,
  avatarUrlFromConfig,
  avatarLevel,
  avatarOptionLevel,
  isAvatarOptionUnlocked,
  parseAvatarConfig,
} from "@/lib/avatar";
import {
  AVATAR_ACCESSORIES,
  AVATAR_HEADWEAR,
  type AvatarAccessory,
  type AvatarHeadwear,
} from "@/lib/avatar-accessories";

export default function AvatarBuilder({
  initialSeed,
  initialConfig,
  xp,
}: {
  initialSeed: string;
  initialConfig: string;
  xp: number;
}) {
  const t = useT();
  const parsed = parseAvatarConfig(initialConfig);
  const [seed, setSeed] = useState(initialSeed);
  const [config, setConfig] = useState<AvatarConfig>({ ...AVATAR_DEFAULTS, ...parsed, seed: initialSeed });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const level = avatarLevel(xp);

  const url = useMemo(() => avatarUrlFromConfig({ ...config, seed }), [config, seed]);

  function set(key: keyof AvatarConfig, value: string) {
    setConfig((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  function randomise() {
    const nextSeed = Math.random().toString(36).slice(2, 10);
    setSeed(nextSeed);
    setSaved(false);
  }

  async function save() {
    setError("");
    try {
      const response = await fetch("/api/me/avatar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ seed, config }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        if (payload?.error === "avatar_locked") {
          setError(t("avatar.lockedError"));
          return;
        }
        throw new Error("avatar");
      }
      setSaved(true);
    } catch {
      setError(t("common.error"));
    }
  }

  return (
    <main className="field field--pink avatar-builder">
      <div className="avatar-builder__wrap">
        <header>
          <h1 className="display">{t("avatar.title")}</h1>
          <p className="auth-sub">{t("avatar.sub")}</p>
          <span className="chip">{t("avatar.level", { level })}</span>
        </header>

        <div className="avatar-builder__grid">
          <div className="avatar-preview card" data-tour="avatar-preview">
            <img src={url} alt={t("common.avatar")} />
            <button className="btn" type="button" onClick={randomise}>🎲 {t("avatar.randomise")}</button>
            <p className="caption">{t("avatar.credits")}</p>
          </div>

          <div className="avatar-controls card" data-tour="avatar-controls">
            <label className="avatar-control">
              <span>{t("avatar.seed")}</span>
              <input value={seed} maxLength={40} onChange={(event) => setSeed(event.target.value)} />
            </label>
            <label className="avatar-control">
              <span>{t("avatar.top")}</span>
              <select value={config.top ?? AVATAR_DEFAULTS.top} onChange={(event) => set("top", event.target.value)}>
                {AVATAR_TOPS.map((value) => (
                  <option key={value} value={value}>{t(`avatar.top.${value}`)}</option>
                ))}
              </select>
            </label>
            <label className="avatar-control">
              <span>{t("avatar.outfit")}</span>
              <select value={config.outfit ?? AVATAR_DEFAULTS.outfit} onChange={(event) => set("outfit", event.target.value)}>
                {AVATAR_OUTFITS.map((value) => (
                  <option key={value} value={value}>{t(`avatar.outfit.${value}`)}</option>
                ))}
              </select>
            </label>
            <label className="avatar-control">
              <span>{t("avatar.glasses")}</span>
              <select value={config.glasses ?? ""} onChange={(event) => set("glasses", event.target.value)}>
                {AVATAR_GLASSES.map((value) => (
                  <option key={value || "none"} value={value}>{t(`avatar.glasses.${value || "none"}`)}</option>
                ))}
              </select>
            </label>

            <label className="avatar-control">
              <span>{t("avatar.headwear")}</span>
              <select value={config.headwear ?? "none"} onChange={(event) => set("headwear", event.target.value as AvatarHeadwear)}>
                {AVATAR_HEADWEAR.map((value) => {
                  const unlocked = isAvatarOptionUnlocked("headwear", value, level);
                  return (
                    <option key={value} value={value} disabled={!unlocked}>
                      {t(`avatar.headwear.${value}`)}{unlocked ? "" : ` · L${avatarOptionLevel("headwear", value)}`}
                    </option>
                  );
                })}
              </select>
            </label>
            <label className="avatar-control">
              <span>{t("avatar.accessory")}</span>
              <select value={config.accessory ?? "none"} onChange={(event) => set("accessory", event.target.value as AvatarAccessory)}>
                {AVATAR_ACCESSORIES.map((value) => {
                  const unlocked = isAvatarOptionUnlocked("accessory", value, level);
                  return (
                    <option key={value} value={value} disabled={!unlocked}>
                      {t(`avatar.accessory.${value}`)}{unlocked ? "" : ` · L${avatarOptionLevel("accessory", value)}`}
                    </option>
                  );
                })}
              </select>
            </label>

            {([
              ["skin", t("avatar.skin")],
              ["hair", t("avatar.hair")],
              ["shirt", t("avatar.shirt")],
              ["pants", t("avatar.pants")],
              ["shoes", t("avatar.shoes")],
              ["background", t("avatar.background")],
            ] as const).map(([key, label]) => (
              <div className="avatar-control" key={key}>
                <span>{label}</span>
                <div className="avatar-colors">
                  {AVATAR_COLORS[key].map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={config[key] === color ? "is-selected" : ""}
                      style={{ background: `#${color}` }}
                      aria-label={`${label} ${color}`}
                      onClick={() => set(key, color)}
                    />
                  ))}
                </div>
              </div>
            ))}

            <div className="avatar-accessory-picker" data-tour="avatar-accessories">
              <div className="avatar-accessory-picker__head">
                <span>{t("avatar.headwear")}</span>
                <small>{t("avatar.accessoriesHint")}</small>
              </div>
              <div className="avatar-accessory-grid">
                {AVATAR_HEADWEAR.map((value) => {
                  const unlocked = isAvatarOptionUnlocked("headwear", value, level);
                  return (
                    <button
                      key={value}
                      type="button"
                      className={`avatar-accessory${config.headwear === value ? " is-selected" : ""}${unlocked ? "" : " is-locked"}`}
                      onClick={() => set("headwear", value)}
                      disabled={!unlocked}
                      aria-pressed={config.headwear === value}
                      title={unlocked ? t(`avatar.headwear.${value}`) : `${t(`avatar.headwear.${value}`)} · ${t("avatar.levelRequired", { level: avatarOptionLevel("headwear", value) })}`}
                    >
                      <img src={avatarUrlFromConfig({ ...config, seed, headwear: value, accessory: "none" })} alt="" width={58} height={58} />
                      <span>{t(`avatar.headwear.${value}`)}</span>
                      {!unlocked ? <small className="avatar-accessory__lock">L{avatarOptionLevel("headwear", value)}</small> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="avatar-accessory-picker">
              <div className="avatar-accessory-picker__head">
                <span>{t("avatar.accessory")}</span>
                <small>{t("avatar.accessoriesHint")}</small>
              </div>
              <div className="avatar-accessory-grid">
                {AVATAR_ACCESSORIES.map((value) => {
                  const unlocked = isAvatarOptionUnlocked("accessory", value, level);
                  return (
                    <button
                      key={value}
                      type="button"
                      className={`avatar-accessory${config.accessory === value ? " is-selected" : ""}${unlocked ? "" : " is-locked"}`}
                      onClick={() => set("accessory", value)}
                      disabled={!unlocked}
                      aria-pressed={config.accessory === value}
                      title={unlocked ? t(`avatar.accessory.${value}`) : `${t(`avatar.accessory.${value}`)} · ${t("avatar.levelRequired", { level: avatarOptionLevel("accessory", value) })}`}
                    >
                      <img src={avatarUrlFromConfig({ ...config, seed, headwear: config.headwear ?? "none", accessory: value })} alt="" width={58} height={58} />
                      <span>{t(`avatar.accessory.${value}`)}</span>
                      {!unlocked ? <small className="avatar-accessory__lock">L{avatarOptionLevel("accessory", value)}</small> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button className="btn btn--primary" type="button" data-tour="avatar-save" onClick={() => void save()}>
                {saved ? t("avatar.saved") : t("avatar.save")}
              </button>
            </div>
            {error ? <p className="auth-error">{error}</p> : null}
          </div>
        </div>
      </div>
    </main>
  );
}
