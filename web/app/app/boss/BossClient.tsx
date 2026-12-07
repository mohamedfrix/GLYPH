"use client";

import Link from "next/link";
import { useT } from "@/components/I18nProvider";
import { useEffect, useRef, useState } from "react";
import type { LayersModel } from "@tensorflow/tfjs";

const SIZE = 560;

type Quality = { ink: number; bbox: { x: number; y: number; w: number; h: number }; ok: boolean };
type Prediction = { label: number; confidence: number };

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
      if (data[(y * SIZE + x) * 4 + 3] > 20) {
        count += 1;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }
  if (count === 0) return null;
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const ink = count / (SIZE * SIZE);
  return { ink, bbox: { x: minX, y: minY, w, h }, ok: ink >= 0.03 && ink <= 0.35 && w >= 140 && h >= 140 };
}

function renderPng(canvas: HTMLCanvasElement, size: number): string {
  const out = document.createElement("canvas");
  out.width = size;
  out.height = size;
  const context = out.getContext("2d");
  if (!context) return "";
  context.fillStyle = "#000";
  context.fillRect(0, 0, size, size);
  context.drawImage(canvas, 0, 0, size, size);
  return out.toDataURL("image/png");
}

export default function BossClient({ initialTarget }: { initialTarget: number }) {
  const t = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modelRef = useRef<LayersModel | null>(null);
  const drawing = useRef(false);
  const currentStroke = useRef<[number, number][]>([]);
  const strokesRef = useRef<[number, number][][]>([]);
  const [target, setTarget] = useState(initialTarget);
  const [modelName, setModelName] = useState("");
  const [ready, setReady] = useState(false);
  const [noModel, setNoModel] = useState(false);
  const [quality, setQuality] = useState<Quality | null>(null);
  const [prediction, setPrediction] = useState<Prediction[] | null>(null);
  const [verdict, setVerdict] = useState<"win" | "lose" | null>(null);
  const [busy, setBusy] = useState(false);
  const [xp, setXp] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const raw = localStorage.getItem("glyph_latest_model");
    if (!raw) {
      Promise.resolve().then(() => setNoModel(true));
      return;
    }
    Promise.resolve()
      .then(() => JSON.parse(raw) as { key: string; name: string; createdAt?: number })
      .then(async (meta) => {
        if (!meta.createdAt || Date.now() - meta.createdAt > 6 * 60 * 60 * 1000) {
          localStorage.removeItem("glyph_latest_model");
          const tf = await import("@tensorflow/tfjs");
          await tf.ready();
          await tf.io.removeModel(meta.key).catch(() => undefined);
          setNoModel(true);
          return;
        }
        const tf = await import("@tensorflow/tfjs");
        await tf.ready();
        const model = await tf.loadLayersModel(meta.key);
        modelRef.current = model;
        setModelName(meta.name || "ORACLE");
        setReady(true);
      })
      .catch(() => setNoModel(true));
    return () => {
      modelRef.current?.dispose();
    };
  }, []);

  function point(event: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const rect = event.currentTarget.getBoundingClientRect();
    return [((event.clientX - rect.left) / rect.width) * SIZE, ((event.clientY - rect.top) / rect.height) * SIZE];
  }

  function start(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!ready) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    currentStroke.current = [point(event)];
    setPrediction(null);
    setVerdict(null);
    setXp(null);
    setError("");
  }

  function move(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const next = point(event);
    const context = canvasRef.current?.getContext("2d");
    const previous = currentStroke.current.at(-1);
    if (!context || !previous) return;
    currentStroke.current.push(next);
    context.strokeStyle = "#FFF8E7";
    context.lineWidth = 34;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(previous[0], previous[1]);
    context.lineTo(next[0], next[1]);
    context.stroke();
  }

  function end() {
    if (!drawing.current) return;
    drawing.current = false;
    if (currentStroke.current.length > 1) strokesRef.current.push(currentStroke.current);
    currentStroke.current = [];
    const canvas = canvasRef.current;
    if (canvas) setQuality(measure(canvas));
  }

  function clear() {
    const context = canvasRef.current?.getContext("2d");
    if (context) context.clearRect(0, 0, SIZE, SIZE);
    strokesRef.current = [];
    currentStroke.current = [];
    setQuality(null);
    setPrediction(null);
    setVerdict(null);
    setXp(null);
    setTarget(Math.floor(Math.random() * 10));
    setError("");
  }

  async function ask() {
    const canvas = canvasRef.current;
    const model = modelRef.current;
    if (!canvas || !model) return;
    const currentQuality = measure(canvas);
    if (!currentQuality?.ok) {
      setError(t("boss.tooSmall"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const tf = (await import("@tensorflow/tfjs")) as typeof import("@tensorflow/tfjs");
      const small = document.createElement("canvas");
      small.width = 28;
      small.height = 28;
      const smallContext = small.getContext("2d");
      if (!smallContext) throw new Error("canvas");
      smallContext.fillStyle = "#000";
      smallContext.fillRect(0, 0, 28, 28);
      smallContext.drawImage(canvas, 3, 3, 22, 22);
      const pixels = smallContext.getImageData(0, 0, 28, 28).data;
      const inputValues = new Float32Array(28 * 28);
      for (let i = 0; i < inputValues.length; i += 1) inputValues[i] = pixels[i * 4] / 255;
      const input = tf.tensor4d(inputValues, [1, 28, 28, 1]);
      const output = model.predict(input) as import("@tensorflow/tfjs").Tensor;
      const values = Array.from(await output.data());
      input.dispose();
      output.dispose();
      const top = values
        .map((confidence, label) => ({ label, confidence }))
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, 3);
      setPrediction(top);
      setVerdict(top[0]?.label === target ? "lose" : "win");
      void fetch("/api/quests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "test" }),
      }).catch(() => null);

      const roundResponse = await fetch("/api/rounds", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode: "boss", target }) });
      const round = await roundResponse.json();
      if (!roundResponse.ok) throw new Error("round");
      const saveResponse = await fetch("/api/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          roundId: round.round,
          label: target,
          strokes: strokesRef.current,
          inkRatio: currentQuality.ink,
          bbox: currentQuality.bbox,
          strokeWidth: 34,
          components: strokesRef.current.length,
          durationMs: 0,
          pointerType: "touch",
          image28: renderPng(canvas, 28),
          image112: renderPng(canvas, 112),
        }),
      });
      if (saveResponse.ok) {
        const finishResponse = await fetch(`/api/rounds/${round.round}/finish`, { method: "POST" });
        if (finishResponse.ok) {
          const finish = await finishResponse.json();
          setXp(finish.xp ?? 10);
        }
      }
    } catch {
      setError(t("boss.error"));
    } finally {
      setBusy(false);
    }
  }

  if (noModel) {
    return (
      <main className="field field--lavender boss-page">
        <div className="boss-wrap">
          <div className="card boss-empty">
            <h1 className="display">{t("boss.title")}</h1>
            <p className="auth-sub">{t("boss.noModel")}</p>
            <Link className="btn btn--primary" href="/app/trainer">{t("boss.train")} →</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="field field--lavender boss-page">
      <div className="boss-wrap">
        <header>
          <p className="label">{t("brand.tagline")}</p>
          <h1 className="display">{t("boss.title")}</h1>
          <p className="auth-sub">{t("boss.sub")}</p>
        </header>

        <div className="boss-grid">
          <section className="card boss-canvas-card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span className="label">{t("boss.target")}</span>
              <span className="boss-target">{target}</span>
            </div>
            <h2 className="boss-draw">{t("boss.draw", { digit: target })}</h2>
            <div className="canvas-frame boss-frame">
              <div className="canvas-wrap">
                <canvas
                  ref={canvasRef}
                  width={SIZE}
                  height={SIZE}
                  onPointerDown={start}
                  onPointerMove={move}
                  onPointerUp={end}
                  onPointerCancel={end}
                  aria-label={t("boss.draw", { digit: target })}
                />
              </div>
            </div>
            <div className="boss-actions">
              <button className="btn" type="button" onClick={clear}>{t("play.clear")}</button>
              <button className="btn btn--primary" type="button" onClick={() => void ask()} disabled={!ready || busy || !quality?.ok}>
                {busy ? t("boss.saving") : t("boss.submit")} →
              </button>
            </div>
            <p className="caption">{!ready ? t("boss.loading") : quality?.ok ? t("boss.ready") : t("boss.ready")}</p>
            {error ? <p className="auth-error">{error}</p> : null}
          </section>

          <aside className="boss-side">
            <div className="card boss-oracle">
              <img src="/brand/mascot/svg/B4-expression-confident.svg" alt="ORACLE" />
              <p className="label">{t("boss.model", { name: modelName || "ORACLE" })}</p>
            </div>

            {verdict ? (
              <div className={`card boss-verdict ${verdict === "win" ? "is-win" : "is-lose"}`}>
                <span className="stamp"><span className="display">{verdict === "win" ? t("boss.win") : t("boss.lose")}</span></span>
                {prediction ? (
                  <div className="boss-prediction">
                    <p className="label">{t("boss.top3")}</p>
                    {prediction.map((item) => (
                      <div className="boss-prediction__row" key={item.label}>
                        <span className="boss-prediction__digit">{item.label}</span>
                        <span className="boss-prediction__bar"><span style={{ width: `${Math.max(2, item.confidence * 100)}%` }} /></span>
                        <span className="boss-prediction__value">{Math.round(item.confidence * 100)}%</span>
                      </div>
                    ))}
                  </div>
                ) : null}
                {xp !== null ? <p className="caption">{t("boss.saved", { xp })}</p> : null}
                <button className="btn" type="button" onClick={clear}>{t("boss.retry")}</button>
              </div>
            ) : (
              <div className="card boss-tip">
                <p className="label">{t("play.quality")}</p>
                <p className="caption">{quality?.ok ? t("boss.ready") : t("boss.tooSmall")}</p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
