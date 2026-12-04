"use client";

import Link from "next/link";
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
  parseAvatarConfig,
} from "@/lib/avatar";

export default function AvatarBuilder({
  initialSeed,
  initialConfig,
}: {
  initialSeed: string;
  initialConfig: string;
}) {
  const t = useT();
  const parsed = parseAvatarConfig(initialConfig);
  const [seed, setSeed] = useState(initialSeed);
  const [config, setConfig] = useState<AvatarConfig>({ ...AVATAR_DEFAULTS, ...parsed, seed: initialSeed });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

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
      if (!response.ok) throw new Error("avatar");
      setSaved(true);
    } catch {
      setError(t("common.error"));
    }
  }

  return (
    <main className="field field--pink avatar-builder">
      <div className="avatar-builder__wrap">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <Link href="/app" className="link"><span className="back-arrow" aria-hidden="true">←</span> {t("avatar.back")}</Link>
          <span className="label">ORACLE LAB</span>
        </div>
        <header>
          <h1 className="display">{t("avatar.title")}</h1>
          <p className="auth-sub">{t("avatar.sub")}</p>
        </header>

        <div className="avatar-builder__grid">
          <div className="avatar-preview card">
            <img src={url} alt={t("common.avatar")} />
            <button className="btn" type="button" onClick={randomise}>🎲 {t("avatar.randomise")}</button>
            <p className="caption">{t("avatar.credits")}</p>
          </div>

          <div className="avatar-controls card">
            <label className="avatar-control">
              <span>{t("avatar.seed")}</span>
              <input value={seed} maxLength={40} onChange={(event) => setSeed(event.target.value)} />
            </label>
            <label className="avatar-control">
              <span>{t("avatar.top")}</span>
              <select value={config.top ?? AVATAR_DEFAULTS.top} onChange={(event) => set("top", event.target.value)}>
                {AVATAR_TOPS.map((value) => <option key={value} value={value}>{t(`avatar.top.${value}`)}</option>)}
              </select>
            </label>
            <label className="avatar-control">
              <span>{t("avatar.outfit")}</span>
              <select value={config.outfit ?? AVATAR_DEFAULTS.outfit} onChange={(event) => set("outfit", event.target.value)}>
                {AVATAR_OUTFITS.map((value) => <option key={value} value={value}>{t(`avatar.outfit.${value}`)}</option>)}
              </select>
            </label>
            <label className="avatar-control">
              <span>{t("avatar.glasses")}</span>
              <select value={config.glasses ?? ""} onChange={(event) => set("glasses", event.target.value)}>
                {AVATAR_GLASSES.map((value) => <option key={value || "none"} value={value}>{t(`avatar.glasses.${value || "none"}`)}</option>)}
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

            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button className="btn btn--primary" type="button" onClick={() => void save()}>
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
