"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { LayersModel } from "@tensorflow/tfjs";
import { useLocale, useT } from "@/components/I18nProvider";
import OracleLoading from "@/components/OracleLoading";
import { avatarUrlFromConfig } from "@/lib/avatar";
import { base64ToFloat32, type ModelArchitecture, type SerializedWeight } from "@/lib/model-format";
import { specFromArchitecture } from "@/lib/model-specs";
import { isRtl } from "@/lib/i18n";
import { prepareBackend } from "@/lib/tf-backend";

type Detail = {
  id: string;
  name: string;
  preset: string;
  params: number;
  dataset_size: number;
  accuracy: number;
  created_at: string;
  user_name?: string;
  avatar_seed?: string | null;
  architecture?: string | null;
  weights?: string | null;
  expires_at?: string;
};

type Prediction = { label: number; confidence: number };

// React development StrictMode mounts effects twice. A module-level promise
// cache keeps the large model response to a single network request.
const detailCache = new Map<string, Promise<Detail>>();

function loadDetail(id: string): Promise<Detail> {
  const cached = detailCache.get(id);
  if (cached) return cached;
  const request = fetch(`/api/models/${encodeURIComponent(id)}`)
    .then(async (response) => {
      if (!response.ok) throw new Error("model");
      const data = (await response.json()) as { model: Detail };
      return data.model;
    })
    .catch((cause) => {
      detailCache.delete(id);
      throw cause;
    });
  detailCache.set(id, request);
  return request;
}

function buildModel(tf: typeof import("@tensorflow/tfjs"), architecture: ModelArchitecture): LayersModel {
  const model = tf.sequential();
  if (architecture.kind === "basic") {
    if (architecture.preset === "seedling") {
      model.add(tf.layers.conv2d({ inputShape: [28, 28, 1], filters: 8, kernelSize: 3, activation: "relu", padding: "same" }));
      model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
      model.add(tf.layers.flatten());
      model.add(tf.layers.dense({ units: architecture.version === 2 ? 24 : 32, activation: "relu" }));
    } else if (architecture.preset === "wide") {
      model.add(tf.layers.conv2d({ inputShape: [28, 28, 1], filters: 32, kernelSize: 3, activation: "relu", padding: "same" }));
      model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
      model.add(tf.layers.conv2d({ filters: 64, kernelSize: 3, activation: "relu", padding: "same" }));
      model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
      model.add(tf.layers.flatten());
      model.add(tf.layers.dense({ units: 128, activation: "relu" }));
      model.add(tf.layers.dropout({ rate: 0.3 }));
    } else {
      model.add(tf.layers.conv2d({ inputShape: [28, 28, 1], filters: 6, kernelSize: 5, activation: "tanh", padding: "valid" }));
      model.add(tf.layers.averagePooling2d({ poolSize: 2 }));
      model.add(tf.layers.conv2d({ filters: 16, kernelSize: 5, activation: "tanh", padding: "valid" }));
      model.add(tf.layers.averagePooling2d({ poolSize: 2 }));
      model.add(tf.layers.flatten());
      model.add(tf.layers.dense({ units: 120, activation: "tanh" }));
      model.add(tf.layers.dense({ units: 84, activation: "tanh" }));
    }
  } else {
    let needsInput = true;
    let flattened = false;
    for (const layer of architecture.layers) {
      if (layer.type === "conv") {
        model.add(
          tf.layers.conv2d({
            ...(needsInput ? { inputShape: [28, 28, 1] as [number, number, number] } : {}),
            filters: layer.filters,
            kernelSize: layer.kernel,
            activation: "relu",
            padding: "same",
          }),
        );
        model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
        needsInput = false;
        flattened = false;
      } else {
        if (needsInput) {
          model.add(tf.layers.flatten({ inputShape: [28, 28, 1] }));
          needsInput = false;
          flattened = true;
        } else if (!flattened) {
          model.add(tf.layers.flatten());
          flattened = true;
        }
        model.add(tf.layers.dense({ units: layer.units, activation: "relu" }));
      }
    }
    if (needsInput) model.add(tf.layers.flatten({ inputShape: [28, 28, 1] }));
    else if (!flattened) model.add(tf.layers.flatten());
    if (architecture.dropout > 0) model.add(tf.layers.dropout({ rate: architecture.dropout }));
  }
  model.add(tf.layers.dense({ units: 10, activation: "softmax" }));
  return model;
}

function pixelsFrom(canvas: HTMLCanvasElement): Float32Array {
  const out = document.createElement("canvas");
  out.width = 28;
  out.height = 28;
  const context = out.getContext("2d", { willReadFrequently: true });
  if (!context) return new Float32Array(784);
  context.fillStyle = "#000";
  context.fillRect(0, 0, 28, 28);
  context.drawImage(canvas, 0, 0, 28, 28);
  const data = context.getImageData(0, 0, 28, 28).data;
  const values = new Float32Array(784);
  for (let i = 0; i < values.length; i += 1) values[i] = data[i * 4] / 255;
  return values;
}

export default function ModelCardPage() {
  const params = useParams<{ id: string }>();
  const t = useT();
  const locale = useLocale();
  const dir = isRtl(locale) ? "rtl" : "ltr";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<[number, number] | null>(null);
  const modelRef = useRef<LayersModel | null>(null);

  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [loadedId, setLoadedId] = useState("");
  const [preparingId, setPreparingId] = useState("");
  const [weightsReady, setWeightsReady] = useState(false);
  const id = decodeURIComponent(params.id);
  const loading = loadedId !== id;
  const stage = preparingId === id ? t("modelCard.preparing") : t("modelCard.downloading");
  const [prediction, setPrediction] = useState<Prediction[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    loadDetail(id)
      .then(async (model) => {
        if (cancelled) return;
        if (model.expires_at && new Date(model.expires_at).getTime() <= Date.now()) {
          detailCache.delete(id);
          throw new Error("expired");
        }
        setError("");
        setDetail(model);
        if (!model.architecture || !model.weights) {
          setWeightsReady(false);
          return;
        }
        setPreparingId(id);
        try {
          const architecture = JSON.parse(model.architecture) as ModelArchitecture;
          const weights = JSON.parse(model.weights) as SerializedWeight[];
          const tf = await import("@tensorflow/tfjs");
          // Card inference is one 28x28 sample; CPU is deterministic and
          // cannot inherit a hung WebGPU backend from another route.
          await prepareBackend(tf, "cpu");
          const built = buildModel(tf, architecture);
          built.setWeights(weights.map((weight) => tf.tensor(base64ToFloat32(weight.data), weight.shape)));
          modelRef.current = built;
          setWeightsReady(true);
        } catch {
          setWeightsReady(false);
        }
      })
      .catch(() => {
        if (!cancelled) setError(t("modelCard.notFound"));
      })
      .finally(() => {
        if (!cancelled) setLoadedId(id);
      });
    return () => {
      cancelled = true;
      modelRef.current?.dispose();
    };
  }, [id, t]);

  function point(event: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const rect = event.currentTarget.getBoundingClientRect();
    return [((event.clientX - rect.left) / rect.width) * 280, ((event.clientY - rect.top) / rect.height) * 280];
  }

  function start(event: React.PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    last.current = point(event);
    setPrediction(null);
  }

  function move(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const context = canvasRef.current?.getContext("2d");
    const next = point(event);
    if (!context || !last.current) return;
    context.strokeStyle = "#FFF8E7";
    context.lineWidth = 22;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(last.current[0], last.current[1]);
    context.lineTo(next[0], next[1]);
    context.stroke();
    last.current = next;
  }

  function end() {
    drawing.current = false;
    last.current = null;
  }

  function clear() {
    const context = canvasRef.current?.getContext("2d");
    if (context) context.clearRect(0, 0, 280, 280);
    setPrediction(null);
  }

  async function predict() {
    const canvas = canvasRef.current;
    const model = modelRef.current;
    if (!canvas || !model) return;
    setBusy(true);
    setError("");
    try {
      const tf = (await import("@tensorflow/tfjs")) as typeof import("@tensorflow/tfjs");
      const input = tf.tensor4d(pixelsFrom(canvas), [1, 28, 28, 1]);
      const output = model.predict(input) as import("@tensorflow/tfjs").Tensor;
      const values = Array.from(await output.data());
      input.dispose();
      output.dispose();
      setPrediction(
        values
          .map((confidence, label) => ({ label, confidence }))
          .sort((a, b) => b.confidence - a.confidence)
          .slice(0, 3),
      );
    } catch {
      setError(t("modelCard.predictError"));
    } finally {
      setBusy(false);
    }
  }

  const architecture = (() => {
    if (!detail?.architecture) return null;
    try {
      return JSON.parse(detail.architecture) as ModelArchitecture;
    } catch {
      return null;
    }
  })();
  const modelSpec = architecture ? specFromArchitecture(architecture, 20) : null;

  if (loading) {
    return <OracleLoading title={stage} body={t("modelCard.waitBody")} label="ORACLE" />;
  }

  return (
    <main className="field field--mint" dir={dir} lang={locale}>
      <div className="app-content" style={{ maxWidth: 900, textAlign: dir === "rtl" ? "right" : "left" }}>
        {error ? <p className="auth-error">{error}</p> : null}
        {detail ? (
          <>
            <div className="row" style={{ justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div>
                <p className="label">{t("modelCard.title")}</p>
                <h1 style={{ fontSize: "clamp(38px, 8vw, 60px)", lineHeight: 0.98, overflowWrap: "anywhere" }}>{detail.name}</h1>
                <p className="caption">
                  {t("modelCard.owner")}: {detail.user_name ?? "—"} · {new Date(detail.created_at).toLocaleDateString(locale)}
                </p>
                {detail.expires_at ? (
                  <p className="caption" style={{ margin: 0 }}>
                    {t("models.expiresAt", { time: new Date(detail.expires_at).toLocaleString(locale) })}
                  </p>
                ) : null}
              </div>
              {detail.avatar_seed ? (
                <img
                  src={avatarUrlFromConfig({ seed: detail.avatar_seed })}
                  alt=""
                  width={64}
                  height={64}
                  style={{ border: "var(--border-sm)", borderRadius: 12 }}
                />
              ) : null}
            </div>

            <div className="stat-grid model-card-stats">
              <div className="stat-card">
                <p className="label">{t("modelCard.accuracy")}</p>
                <div className="stat-value">{Math.round(detail.accuracy * 100)}%</div>
              </div>
              <div className="stat-card">
                <p className="label">{t("modelCard.params")}</p>
                <div className="stat-value">{detail.params.toLocaleString("en-US")}</div>
              </div>
              <div className="stat-card">
                <p className="label">{t("modelCard.dataset")}</p>
                <div className="stat-value">{detail.dataset_size.toLocaleString("en-US")}</div>
              </div>
              <div className="stat-card">
                <p className="label">{t("modelCard.weights")}</p>
                <div className="stat-value">{weightsReady ? "✓" : "—"}</div>
              </div>
            </div>

            <section className="card" style={{ marginTop: 16 }}>
              <h2 className="section-title" style={{ fontSize: 24 }}>{t("modelCard.architecture")}</h2>
              {modelSpec ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <p style={{ margin: 0 }}>
                    {t("modelCard.input")}: 28 × 28 × 1 · {t("modelCard.output")}: 10
                  </p>
                  {modelSpec.layers.map((layer, index) => (
                    <p key={index} style={{ margin: 0 }}>
                      {index + 1}.{" "}
                      {layer.type === "conv"
                        ? `Conv2D · ${layer.filters} filters · kernel ${layer.kernel} · ${layer.activation} · ${layer.padding}${layer.pool ? ` · ${layer.pool}` : ""}`
                        : layer.type === "dense"
                          ? `Dense · ${layer.units} units · ${layer.activation}`
                          : layer.type === "dropout"
                            ? `Dropout · ${Math.round(layer.rate * 100)}%`
                            : "Flatten"}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="caption">{t("modelCard.legacy")}</p>
              )}
            </section>

            <section className="card" style={{ marginTop: 16 }}>
              <h2 className="section-title" style={{ fontSize: 24 }}>{t("modelCard.test")}</h2>
              <p className="caption">{t("modelCard.testHint")}</p>
              {!weightsReady ? (
                <p className="caption">{t("modelCard.noWeights")}</p>
              ) : (
                <div className="trainer-test">
                  <div className="trainer-test__pad">
                    <canvas
                      ref={canvasRef}
                      width={280}
                      height={280}
                      aria-label={t("modelCard.testHint")}
                      onPointerDown={start}
                      onPointerMove={move}
                      onPointerUp={end}
                      onPointerCancel={end}
                    />
                  </div>
                  <div className="trainer-test__side">
                    {prediction ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        <p className="label" style={{ margin: 0 }}>{t("modelCard.confidence")}</p>
                        {prediction.map((item) => (
                          <div key={item.label} className="row" style={{ justifyContent: "space-between", gap: 10 }}>
                            <strong style={{ fontSize: 26 }}>{item.label}</strong>
                            <span>{Math.round(item.confidence * 100)}%</span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                    <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                      <button type="button" className="btn btn--primary" onClick={predict} disabled={busy}>
                        {busy ? t("modelCard.running") : t("modelCard.predict")}
                      </button>
                      <button type="button" className="btn" onClick={clear}>{t("modelCard.clear")}</button>
                    </div>
                  </div>
                </div>
              )}
            </section>

            <div className="row" style={{ gap: 12, marginTop: 18 }}>
              <Link className="btn" href="/app/ranks?tab=models">{t("modelCard.back")}</Link>
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}
