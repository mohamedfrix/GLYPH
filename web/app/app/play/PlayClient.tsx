"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "@/components/I18nProvider";

const SIZE = 560;
const DIGITS = 10;

type Point = [number, number];
type Stroke = Point[];
type Bbox = { x: number; y: number; w: number; h: number };
type Quality = { ink: number; bbox: Bbox; ok: boolean; kind: "good" | "tooLittle" | "tooMuch" | "tooSmall" | "tooBig" };

function measure(canvas: HTMLCanvasElement): Quality | null {
  const context = canvas.getContext("2d");
  if (!context) return null;

  const data = context.getImageData(0, 0, SIZE, SIZE).data;
  let count = 0;
  let minX = SIZE;
  let minY = SIZE;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const alpha = data[(y * SIZE + x) * 4 + 3];
      if (alpha > 20) {
        count += 1;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (count === 0) return null;

  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const ink = count / (SIZE * SIZE);
  const ok = ink >= 0.03 && ink <= 0.35 && w >= 140 && h >= 140 && w <= 504 && h <= 504;

  let kind: Quality["kind"] = "good";
  if (ink < 0.03) kind = "tooLittle";
  else if (ink > 0.35) kind = "tooMuch";
  else if (w < 140 || h < 140) kind = "tooSmall";
  else if (w > 504 || h > 504) kind = "tooBig";

  return { ink, bbox: { x: minX, y: minY, w, h }, ok, kind };
}

function renderPng(strokes: Stroke[], size: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return "";

  context.fillStyle = "#000000";
  context.fillRect(0, 0, size, size);
  context.strokeStyle = "#FFF8E7";
  context.fillStyle = "#FFF8E7";
  context.lineWidth = 34 * (size / SIZE);
  context.lineCap = "round";
  context.lineJoin = "round";

  const scale = size / SIZE;
  for (const stroke of strokes) {
    if (stroke.length === 1) {
      const [x, y] = stroke[0];
      context.beginPath();
      context.arc(x * scale, y * scale, (34 * scale) / 2, 0, Math.PI * 2);
      context.fill();
      continue;
    }
    context.beginPath();
    stroke.forEach(([x, y], index) => {
      if (index === 0) context.moveTo(x * scale, y * scale);
      else context.lineTo(x * scale, y * scale);
    });
    context.stroke();
  }

  return canvas.toDataURL("image/png");
}

export default function PlayClient({ name }: { name: string }) {
  const router = useRouter();
  const t = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const strokeRef = useRef<Stroke>([]);
  const strokesRef = useRef<Stroke[]>([]);
  const pointerRef = useRef("mouse");
  const startedAtRef = useRef(0);
  const autoRef = useRef<number | null>(null);
  const qualityRef = useRef<Quality | null>(null);
  const savingRef = useRef(false);
  const timeRef = useRef(8);
  const skipRef = useRef<() => void>(() => {});

  const [round, setRound] = useState<{ id: string; digits: number[] } | null>(null);
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(8);
  const [quality, setQuality] = useState<Quality | null>(null);
  const [saving, setSaving] = useState(false);
  const [accepted, setAccepted] = useState(0);
  const [hasInk, setHasInk] = useState(false);
  const [grid, setGrid] = useState(true);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const cancelAuto = useCallback(() => {
    if (autoRef.current !== null) {
      window.clearTimeout(autoRef.current);
      autoRef.current = null;
    }
  }, []);

  const resetCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) context.clearRect(0, 0, SIZE, SIZE);
    strokesRef.current = [];
    strokeRef.current = [];
    drawingRef.current = false;
    qualityRef.current = null;
    setQuality(null);
    setHasInk(false);
    startedAtRef.current = 0;
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/rounds", { method: "POST" })
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return;
        if (!data?.round || !Array.isArray(data.digits)) throw new Error("round");
        setRound({ id: data.round, digits: data.digits });
      })
      .catch(() => {
        if (!cancelled) setError(t("play.startError"));
      });
    return () => {
      cancelled = true;
      cancelAuto();
    };
  }, [cancelAuto]);

  const advance = useCallback(() => {
    if (!round) return;
    if (index >= round.digits.length - 1) {
      setDone(true);
      fetch(`/api/rounds/${round.id}/finish`, { method: "POST" })
        .catch(() => null)
        .finally(() => {
          router.push(`/app/result/${round.id}`);
          router.refresh();
        });
      return;
    }

    setIndex((current) => current + 1);
    setTimeLeft(8);
    timeRef.current = 8;
    resetCanvas();
    setError("");
  }, [index, resetCanvas, round, router]);

  const skip = useCallback(() => {
    cancelAuto();
    advance();
  }, [advance, cancelAuto]);

  useEffect(() => {
    skipRef.current = skip;
  }, [skip]);

  useEffect(() => {
    if (!round || done) return;
    timeRef.current = 8;

    const interval = window.setInterval(() => {
      timeRef.current = Math.max(0, timeRef.current - 1);
      setTimeLeft(timeRef.current);
      if (timeRef.current === 0) window.clearInterval(interval);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [round, index, done]);

  useEffect(() => {
    if (!round || done || timeLeft > 0) return;
    if (savingRef.current) return;
    skipRef.current();
  }, [timeLeft, round, done]);

  const saveCurrent = useCallback(async () => {
    const currentQuality = qualityRef.current;
    if (!round || !currentQuality?.ok || savingRef.current) return;
    cancelAuto();
    savingRef.current = true;
    setSaving(true);
    setError("");

    const strokes = strokesRef.current;
    const digit = round.digits[index];
    const image28 = renderPng(strokes, 28);
    const image112 = renderPng(strokes, 112);

    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          roundId: round.id,
          label: digit,
          strokes,
          inkRatio: currentQuality.ink,
          bbox: currentQuality.bbox,
          strokeWidth: 34,
          components: 1,
          durationMs: Math.max(0, Date.now() - startedAtRef.current),
          pointerType: pointerRef.current,
          image28,
          image112,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.error ?? "save_failed");
      }

      setAccepted((value) => value + 1);
      advance();
    } catch {
      setError(t("play.notSaved"));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, [advance, cancelAuto, index, round]);

  function pointFromEvent(event: React.PointerEvent<HTMLCanvasElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return [
      ((event.clientX - rect.left) / rect.width) * SIZE,
      ((event.clientY - rect.top) / rect.height) * SIZE,
    ];
  }

  function onPointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!round || done || saving) return;
    cancelAuto();
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    qualityRef.current = null;
    setQuality(null);
    setHasInk(true);
    pointerRef.current = event.pointerType || "mouse";
    if (!startedAtRef.current) startedAtRef.current = Date.now();

    const point = pointFromEvent(event);
    strokeRef.current = [point];

    const context = canvasRef.current?.getContext("2d");
    if (context) {
      context.fillStyle = "#FFF8E7";
      context.beginPath();
      context.arc(point[0], point[1], 17, 0, Math.PI * 2);
      context.fill();
    }
  }

  function onPointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const point = pointFromEvent(event);
    strokeRef.current.push(point);

    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    const previous = strokeRef.current[strokeRef.current.length - 2] ?? point;
    context.strokeStyle = "#FFF8E7";
    context.lineWidth = 34;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(previous[0], previous[1]);
    context.lineTo(point[0], point[1]);
    context.stroke();
  }

  function onPointerUp() {
    if (!drawingRef.current) return;
    drawingRef.current = false;

    if (strokeRef.current.length > 0) {
      strokesRef.current = [...strokesRef.current, strokeRef.current];
      strokeRef.current = [];
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const result = measure(canvas);
    qualityRef.current = result;
    setQuality(result);

    if (result?.ok) {
      cancelAuto();
      autoRef.current = window.setTimeout(() => {
        void saveCurrent();
      }, 700);
    }
  }

  function undo() {
    if (saving) return;
    cancelAuto();
    strokesRef.current = strokesRef.current.slice(0, -1);
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    context.clearRect(0, 0, SIZE, SIZE);
    context.strokeStyle = "#FFF8E7";
    context.fillStyle = "#FFF8E7";
    context.lineWidth = 34;
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const stroke of strokesRef.current) {
      if (stroke.length === 1) {
        context.beginPath();
        context.arc(stroke[0][0], stroke[0][1], 17, 0, Math.PI * 2);
        context.fill();
      } else {
        context.beginPath();
        stroke.forEach(([x, y], i) => {
          if (i === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        });
        context.stroke();
      }
    }
    const next = measure(canvas);
    qualityRef.current = next;
    setQuality(next);
    setHasInk(strokesRef.current.length > 0);
  }

  function clear() {
    if (saving) return;
    cancelAuto();
    resetCanvas();
    setError("");
  }

  if (!round) {
    return (
      <main className="field field--peach play-page">
        <div className="play-content">
          <h1 className="play-prompt">{t("play.getReady")}</h1>
          <p className="caption">{error || t("play.starting")}</p>
          {error ? (
            <Link className="btn btn--primary" href="/app">{t("common.back")}</Link>
          ) : null}
        </div>
      </main>
    );
  }

  const digit = round.digits[index];

  return (
    <main className="field field--peach play-page">
      <div className="play-content">
        <div className="play-hud">
          <div className="hud">
            <Link className="icon-btn" href="/app" aria-label={t("play.quit")} title={t("play.quit")}>
              <Image src="/icons/close.svg" alt="" width={22} height={22} unoptimized />
            </Link>
            <div style={{ flex: 1 }}>
              <p className="label">
                {t("play.round", { n: index + 1, total: DIGITS })}
              </p>
              <div className="slots" aria-hidden="true">
                {Array.from({ length: DIGITS }, (_, i) => (
                  <span
                    key={i}
                    className={`slot ${i < index ? "slot--done" : ""} ${i === index ? "slot--current" : ""}`}
                  />
                ))}
              </div>
            </div>
            <span className={`timer ${timeLeft <= 2 ? "timer--low" : ""}`} aria-label={t("play.time", { n: timeLeft })}>
              <Image src="/icons/timer.svg" alt="" width={18} height={18} unoptimized />
              {t("play.time", { n: timeLeft })}
            </span>
          </div>
        </div>

        <h1 className="play-prompt">{t("play.draw", { digit })}</h1>

        <div className="canvas-frame">
          <div className="canvas-wrap">
            <div className={`canvas-gridlines ${grid ? "on" : ""}`} aria-hidden="true" />
            <canvas
              ref={canvasRef}
              width={SIZE}
              height={SIZE}
              aria-label={`Drawing canvas. Draw a ${digit}.`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            />
            {!hasInk ? <span className="canvas-hint">→ {t("play.hint")}</span> : null}
          </div>
        </div>

        <div className="card quality-card">
          <div className="quality-head">
            <span className="label">{t("play.quality")}</span>
            <strong style={{ fontSize: 15 }}>
              {quality ? t(quality.ok ? "play.good" : "play.adjust") : t("play.waiting")}
            </strong>
          </div>
          <div className="quality-blocks" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className={quality?.ok && i < 8 ? "on" : timeLeft <= 2 && i < 2 ? "on-low" : ""} />
            ))}
          </div>
          <p>
            {quality
              ? quality.kind === "good"
                ? t("play.goodDetail", {
                    ink: Math.round(quality.ink * 100),
                    fill: Math.round((Math.max(quality.bbox.w, quality.bbox.h) / SIZE) * 100),
                  })
                : t(`play.${quality.kind}`)
              : t("play.startMeasure")}
          </p>
        </div>

        {error ? <p className="auth-error">{error}</p> : null}
        <p className="caption" style={{ textAlign: "center" }}>
          {accepted} {t("play.saved")} · {name === "Guest" ? t("common.guest") : name}
        </p>
      </div>

      <div className="playbar">
        <button className="icon-btn" type="button" onClick={undo} disabled={saving} aria-label={t("play.undo")}>
          <Image src="/icons/undo.svg" alt="" width={24} height={24} unoptimized />
        </button>
        <button className="icon-btn" type="button" onClick={clear} disabled={saving} aria-label={t("play.clear")}>
          <Image src="/icons/clear.svg" alt="" width={24} height={24} unoptimized />
        </button>
        <button
          className={`icon-btn ${grid ? "is-on" : ""}`}
          type="button"
          onClick={() => setGrid((value) => !value)}
          aria-label={t("play.grid")}
          aria-pressed={grid}
        >
          <Image src="/icons/grid.svg" alt="" width={24} height={24} unoptimized />
        </button>
        <button className="icon-btn" type="button" onClick={skip} disabled={saving} aria-label={t("play.skip")}>
          <Image src="/icons/skip.svg" alt="" width={24} height={24} unoptimized />
        </button>
        <button className="btn btn--primary" type="button" onClick={() => void saveCurrent()} disabled={!quality?.ok || saving}>
          {saving ? t("play.saving") : t("play.next")}
        </button>
      </div>
    </main>
  );
}
