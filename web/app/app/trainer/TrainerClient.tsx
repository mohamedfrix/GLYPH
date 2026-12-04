"use client";

import Link from "next/link";
import ConsentBanner from "@/components/ConsentBanner";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LayersModel } from "@tensorflow/tfjs";
import { useT } from "@/components/I18nProvider";

type Tf = typeof import("@tensorflow/tfjs");
type Sample = { label: number; values: Float32Array; source: "starter" | "user" };
type Preset = "seedling" | "lab" | "wide";
type Layer =
  | { id: number; type: "conv"; filters: number; kernel: number }
  | { id: number; type: "dense"; units: number };
type Advanced = {
  layers: Layer[];
  dropout: number;
  lr: number;
  batch: number;
  optimizer: "adam" | "sgd" | "rmsprop";
};
type History = { loss: number[]; acc: number[]; valLoss: number[]; valAcc: number[] };
type Prediction = { label: number; confidence: number };

const SIZE = 28;
const MAX_USER_SAMPLES = 500;

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image"));
    image.src = src;
  });
}

function pixelsFrom(image: CanvasImageSource, rotate = 0, scale = 1, dx = 0, dy = 0): Float32Array {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return new Float32Array(SIZE * SIZE);

  context.fillStyle = "#000";
  context.fillRect(0, 0, SIZE, SIZE);
  context.save();
  context.translate(SIZE / 2 + dx, SIZE / 2 + dy);
  context.rotate((rotate * Math.PI) / 180);
  context.scale(scale, scale);
  context.drawImage(image, -11, -11, 22, 22);
  context.restore();

  const data = context.getImageData(0, 0, SIZE, SIZE).data;
  const values = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < values.length; i += 1) values[i] = data[i * 4] / 255;
  return values;
}

async function starterSamples(): Promise<Sample[]> {
  const samples: Sample[] = [];
  const images = await Promise.all(
    Array.from({ length: 10 }, (_, digit) => loadImage(`/digits/hand-${digit}-canvas-ink.svg`)),
  );
  const variants = Array.from({ length: 20 }, (_, index) => {
    const rotate = ((index % 10) - 5) * 2.2;
    const scale = 0.88 + ((index * 7) % 10) * 0.024;
    const dx = ((index % 5) - 2) * 0.8;
    const dy = (((index * 3) % 5) - 2) * 0.8;
    return [rotate, scale, dx, dy];
  });
  images.forEach((image, label) => {
    for (const [rotate, scale, dx, dy] of variants) {
      samples.push({ label, values: pixelsFrom(image, rotate, scale, dx, dy), source: "starter" });
    }
  });
  return samples;
}

async function userSamplesFrom(
  items: { label: number; image: string }[],
): Promise<Sample[]> {
  const samples: Sample[] = [];
  for (const item of items.slice(0, MAX_USER_SAMPLES)) {
    try {
      const image = await loadImage(item.image);
      samples.push({ label: item.label, values: pixelsFrom(image), source: "user" });
    } catch {
      // A missing legacy image should not break the whole dataset.
    }
  }
  return samples;
}

function compile(tf: Tf, model: LayersModel, optimizer: string, lr: number) {
  const opt =
    optimizer === "sgd"
      ? tf.train.sgd(lr)
      : optimizer === "rmsprop"
        ? tf.train.rmsprop(lr)
        : tf.train.adam(lr);
  model.compile({ optimizer: opt, loss: "categoricalCrossentropy", metrics: ["accuracy"] });
}

function buildPreset(tf: Tf, preset: Preset, lr: number): LayersModel {
  const model = tf.sequential();
  if (preset === "seedling") {
    model.add(tf.layers.conv2d({ inputShape: [28, 28, 1], filters: 8, kernelSize: 3, activation: "relu", padding: "same" }));
    model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
    model.add(tf.layers.flatten());
    model.add(tf.layers.dense({ units: 32, activation: "relu" }));
    model.add(tf.layers.dense({ units: 10, activation: "softmax" }));
  } else if (preset === "wide") {
    model.add(tf.layers.conv2d({ inputShape: [28, 28, 1], filters: 32, kernelSize: 3, activation: "relu", padding: "same" }));
    model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
    model.add(tf.layers.conv2d({ filters: 64, kernelSize: 3, activation: "relu", padding: "same" }));
    model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
    model.add(tf.layers.flatten());
    model.add(tf.layers.dense({ units: 128, activation: "relu" }));
    model.add(tf.layers.dropout({ rate: 0.3 }));
    model.add(tf.layers.dense({ units: 10, activation: "softmax" }));
  } else {
    model.add(tf.layers.conv2d({ inputShape: [28, 28, 1], filters: 6, kernelSize: 5, activation: "tanh", padding: "valid" }));
    model.add(tf.layers.averagePooling2d({ poolSize: 2 }));
    model.add(tf.layers.conv2d({ filters: 16, kernelSize: 5, activation: "tanh", padding: "valid" }));
    model.add(tf.layers.averagePooling2d({ poolSize: 2 }));
    model.add(tf.layers.flatten());
    model.add(tf.layers.dense({ units: 120, activation: "tanh" }));
    model.add(tf.layers.dense({ units: 84, activation: "tanh" }));
    model.add(tf.layers.dense({ units: 10, activation: "softmax" }));
  }
  compile(tf, model, "adam", lr);
  return model;
}

function buildAdvanced(tf: Tf, advanced: Advanced): LayersModel {
  const model = tf.sequential();
  let needsInput = true;

  for (const layer of advanced.layers) {
    if (layer.type === "conv") {
      model.add(
        tf.layers.conv2d({
          ...(needsInput ? { inputShape: [28, 28, 1] as [number, number, number] } : {}),
          filters: Math.max(2, Math.min(64, layer.filters)),
          kernelSize: layer.kernel % 2 === 0 ? layer.kernel + 1 : layer.kernel,
          activation: "relu",
          padding: "same",
        }),
      );
      model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
      needsInput = false;
    } else {
      if (needsInput) {
        model.add(tf.layers.flatten({ inputShape: [28, 28, 1] }));
        needsInput = false;
      }
      model.add(tf.layers.dense({ units: Math.max(4, Math.min(256, layer.units)), activation: "relu" }));
    }
  }

  if (needsInput) model.add(tf.layers.flatten({ inputShape: [28, 28, 1] }));
  if (advanced.dropout > 0) model.add(tf.layers.dropout({ rate: Math.min(0.8, advanced.dropout) }));
  model.add(tf.layers.dense({ units: 10, activation: "softmax" }));
  compile(tf, model, advanced.optimizer, advanced.lr);
  return model;
}

function LineChart({
  values,
  other,
  color,
  otherColor,
  label,
}: {
  values: number[];
  other: number[];
  color: string;
  otherColor: string;
  label: string;
}) {
  if (values.length === 0) {
    return <div className="trainer-chart trainer-chart--empty">{label}</div>;
  }
  const all = [...values, ...other];
  const max = Math.max(...all, 0.001);
  const min = Math.min(...all, 0);
  const range = max - min || 1;
  const points = (series: number[]) =>
    series
      .map((value, index) => {
        const x = 4 + (index / Math.max(1, series.length - 1)) * 192;
        const y = 76 - ((value - min) / range) * 68;
        return `${x},${y}`;
      })
      .join(" ");
  return (
    <div className="trainer-chart">
      <div className="trainer-chart__head">
        <span className="label">{label}</span>
        <span className="caption">{values.at(-1)?.toFixed(2)}</span>
      </div>
      <svg viewBox="0 0 200 80" role="img" aria-label={`${label}: ${values.at(-1)?.toFixed(2)}`}>
        <line x1="4" y1="76" x2="196" y2="76" stroke="var(--paper-2)" strokeWidth="2" />
        {other.length > 0 ? <polyline points={points(other)} fill="none" stroke={otherColor} strokeWidth="3" strokeDasharray="4 4" /> : null}
        <polyline points={points(values)} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function TestPad({
  t,
  getModel,
  hasModel,
}: {
  t: (key: string, vars?: Record<string, string | number>) => string;
  getModel: () => LayersModel | null;
  hasModel: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<[number, number] | null>(null);
  const [prediction, setPrediction] = useState<Prediction[] | null>(null);
  const [busy, setBusy] = useState(false);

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
    const model = getModel();
    if (!canvas || !model) return;
    setBusy(true);
    try {
      const tf = (await import("@tensorflow/tfjs")) as Tf;
      const inputValues = pixelsFrom(canvas);
      const tensor = tf.tensor4d(inputValues, [1, 28, 28, 1]);
      const output = model.predict(tensor) as import("@tensorflow/tfjs").Tensor;
      const values = Array.from(await output.data());
      tensor.dispose();
      output.dispose();
      const top = values
        .map((confidence, label) => ({ label, confidence }))
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, 3);
      setPrediction(top);
      void fetch("/api/quests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "test" }),
      }).catch(() => null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="trainer-test">
      <div className="trainer-test__pad">
        <canvas
          ref={canvasRef}
          width={280}
          height={280}
          aria-label={t("trainer.testHint")}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        />
      </div>
      <div className="trainer-test__actions">
        <button className="btn" type="button" onClick={clear}>{t("play.clear")}</button>
        <button className="btn btn--primary" type="button" onClick={() => void predict()} disabled={!hasModel || busy}>
          {t("trainer.predict")}
        </button>
      </div>
      {prediction ? (
        <div className="trainer-prediction">
          <p className="label">{t("trainer.top3")}</p>
          {prediction.map((item) => (
            <div className="trainer-prediction__row" key={item.label}>
              <span className="trainer-prediction__digit">{item.label}</span>
              <span className="trainer-prediction__bar">
                <span style={{ width: `${Math.max(2, item.confidence * 100)}%` }} />
              </span>
              <span className="trainer-prediction__value">{Math.round(item.confidence * 100)}%</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="caption">{hasModel ? t("trainer.testHint") : t("trainer.noModel")}</p>
      )}
    </div>
  );
}

export default function TrainerClient() {
  const t = useT();
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<"basic" | "advanced">("basic");
  const [preset, setPreset] = useState<Preset>("seedling");
  const [epochs, setEpochs] = useState(20);
  const [warm, setWarm] = useState(true);
  const [useStarter, setUseStarter] = useState(true);
  const [userItems, setUserItems] = useState<{ label: number; image: string }[]>([]);
  const [counts, setCounts] = useState<{ label: number; n: number }[]>([]);
  const [starter, setStarter] = useState<Sample[]>([]);
  const [starterLoading, setStarterLoading] = useState(true);
  const [loadingData, setLoadingData] = useState(true);
  const [training, setTraining] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<History>({ loss: [], acc: [], valLoss: [], valAcc: [] });
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [confusion, setConfusion] = useState<number[][]>([]);
  const [samples, setSamples] = useState<{ trueLabel: number; predicted: number; values: Float32Array }[]>([]);
  const [params, setParams] = useState(0);
  const [backend, setBackend] = useState("—");
  const [datasetSize, setDatasetSize] = useState(0);
  const [saved, setSaved] = useState(false);
  const [entered, setEntered] = useState(false);
  const [modelName, setModelName] = useState("ORACLE v1");
  const [advanced, setAdvanced] = useState<Advanced>({
    layers: [
      { id: 1, type: "conv", filters: 16, kernel: 3 },
      { id: 2, type: "conv", filters: 32, kernel: 3 },
      { id: 3, type: "dense", units: 64 },
    ],
    dropout: 0.2,
    lr: 0.001,
    batch: 32,
    optimizer: "adam",
  });
  const modelRef = useRef<LayersModel | null>(null);
  const cancelRef = useRef(false);
  const nextLayerId = useRef(4);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/training/dataset")
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return;
        setUserItems(Array.isArray(data.samples) ? data.samples : []);
        setCounts(Array.isArray(data.counts) ? data.counts : []);
      })
      .catch(() => null)
      .finally(() => {
        if (!cancelled) setLoadingData(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    starterSamples()
      .then((items) => {
        if (!cancelled) setStarter(items);
      })
      .catch(() => null)
      .finally(() => {
        if (!cancelled) setStarterLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      modelRef.current?.dispose();
    };
  }, []);

  const countMap = new Map(counts.map((item) => [item.label, item.n]));
  const userTotal = counts.reduce((sum, item) => sum + item.n, 0);

  const addLayer = useCallback((type: "conv" | "dense") => {
    setAdvanced((current) => ({
      ...current,
      layers: [
        ...current.layers,
        type === "conv"
          ? { id: nextLayerId.current++, type: "conv", filters: 16, kernel: 3 }
          : { id: nextLayerId.current++, type: "dense", units: 32 },
      ],
    }));
  }, []);

  const updateLayer = (id: number, patch: Record<string, number>) => {
    setAdvanced((current) => ({
      ...current,
      layers: current.layers.map((layer) => (layer.id === id ? { ...layer, ...patch } : layer)),
    }));
  };

  const removeLayer = (id: number) => {
    setAdvanced((current) => ({ ...current, layers: current.layers.filter((layer) => layer.id !== id) }));
  };

  async function train() {
    if (training) return;
    setError("");
    setSaved(false);
    setEntered(false);
    setAccuracy(null);
    setHistory({ loss: [], acc: [], valLoss: [], valAcc: [] });
    setConfusion([]);
    setSamples([]);
    setTraining(true);
    setStep(2);
    cancelRef.current = false;

    const collected = useStarter ? [...starter, ...(await userSamplesFrom(userItems))] : await userSamplesFrom(userItems);
    if (collected.length < 10) {
      setError(t("trainer.noData"));
      setTraining(false);
      return;
    }

    try {
      const tf = (await import("@tensorflow/tfjs")) as Tf;
      await tf.setBackend("cpu");
      await tf.ready();
      setBackend(tf.getBackend());
      modelRef.current?.dispose();
      const model = mode === "advanced" ? buildAdvanced(tf, advanced) : buildPreset(tf, preset, 0.001);
      modelRef.current = model;
      setParams(model.countParams());

      // Keep validation independent from the augmented starter variants.
      // Prefer a stratified hold-out of the player's own drawings; only fall
      // back to one held-out starter variant per class when there are too few.
      const userPool = shuffled(collected.filter((sample) => sample.source === "user"));
      const starterPool = collected.filter((sample) => sample.source === "starter");
      let valSamples: Sample[] = [];
      let trainSamples: Sample[] = [];

      if (userPool.length >= 10) {
        const byLabel = new Map<number, Sample[]>();
        for (const sample of userPool) {
          const group = byLabel.get(sample.label) ?? [];
          group.push(sample);
          byLabel.set(sample.label, group);
        }
        const heldOut: Sample[] = [];
        for (const group of byLabel.values()) {
          if (group.length >= 2) heldOut.push(group[group.length - 1]);
        }
        const heldIds = new Set(heldOut);
        valSamples = heldOut.length >= 5 ? heldOut : userPool.slice(-Math.max(1, Math.floor(userPool.length * 0.2)));
        const valSet = new Set(valSamples);
        trainSamples = [...starterPool, ...userPool.filter((sample) => !valSet.has(sample) && !heldIds.has(sample))];
        // If the fallback was used, remove those from train too.
        trainSamples = [...starterPool, ...userPool.filter((sample) => !valSet.has(sample))];
      } else {
        valSamples = starterPool.filter((_, index) => index % 20 === 19);
        const valSet = new Set(valSamples);
        trainSamples = [...starterPool.filter((sample) => !valSet.has(sample)), ...userPool];
      }

      if (trainSamples.length === 0 || valSamples.length === 0) {
        trainSamples = collected;
        valSamples = collected.slice(-Math.max(1, Math.floor(collected.length * 0.2)));
      }

      const xs = tf.tensor4d(
        new Float32Array(trainSamples.flatMap((sample) => Array.from(sample.values))),
        [trainSamples.length, 28, 28, 1],
      );
      const ys = tf.oneHot(tf.tensor1d(trainSamples.map((sample) => sample.label), "int32"), 10);
      const vxs = tf.tensor4d(
        new Float32Array(valSamples.flatMap((sample) => Array.from(sample.values))),
        [valSamples.length, 28, 28, 1],
      );
      const vys = tf.oneHot(tf.tensor1d(valSamples.map((sample) => sample.label), "int32"), 10);
      setDatasetSize(collected.length);

      if (warm && starter.length > 0 && mode === "basic") {
        const warmXs = tf.tensor4d(
          new Float32Array(starter.flatMap((sample) => Array.from(sample.values))),
          [starter.length, 28, 28, 1],
        );
        const warmYs = tf.oneHot(tf.tensor1d(starter.map((sample) => sample.label), "int32"), 10);
        await model.fit(warmXs, warmYs, { epochs: 1, batchSize: 32, shuffle: true, verbose: 0, yieldEvery: "never" });
        warmXs.dispose();
        warmYs.dispose();
      }

      const batchSize = mode === "advanced" ? advanced.batch : 32;
      const epochCount = mode === "advanced" ? epochs : preset === "wide" ? 4 : epochs;

      for (let epoch = 1; epoch <= epochCount; epoch += 1) {
        if (cancelRef.current) break;
        for (let start = 0; start < trainSamples.length; start += batchSize) {
          if (cancelRef.current) break;
          const count = Math.min(batchSize, trainSamples.length - start);
          const batchXs = xs.slice([start, 0, 0, 0], [count, 28, 28, 1]);
          const batchYs = ys.slice([start, 0], [count, 10]);
          await model.trainOnBatch(batchXs, batchYs);
          batchXs.dispose();
          batchYs.dispose();
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
        if (cancelRef.current) break;

        const trainEval = model.evaluate(xs, ys) as import("@tensorflow/tfjs").Tensor[];
        const valEval = model.evaluate(vxs, vys) as import("@tensorflow/tfjs").Tensor[];
        const trainLoss = Number(trainEval[0].dataSync()[0]);
        const trainAcc = Number(trainEval[1].dataSync()[0]);
        const valLoss = Number(valEval[0].dataSync()[0]);
        const valAcc = Number(valEval[1].dataSync()[0]);
        trainEval.forEach((tensor) => tensor.dispose());
        valEval.forEach((tensor) => tensor.dispose());
        setHistory((current) => ({
          loss: [...current.loss, trainLoss],
          acc: [...current.acc, trainAcc],
          valLoss: [...current.valLoss, valLoss],
          valAcc: [...current.valAcc, valAcc],
        }));
        setStep(2);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }

      if (cancelRef.current) {
        xs.dispose();
        ys.dispose();
        vxs.dispose();
        vys.dispose();
        setTraining(false);
        return;
      }

      const evaluation = model.evaluate(vxs, vys) as import("@tensorflow/tfjs").Tensor[];
      const values = evaluation.map((tensor) => Number(tensor.dataSync()[0]));
      evaluation.forEach((tensor) => tensor.dispose());
      const valAccuracy = values[1] ?? 0;
      setAccuracy(valAccuracy);
      void fetch("/api/quests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "train" }),
      }).catch(() => null);

      const predicted = model.predict(vxs) as import("@tensorflow/tfjs").Tensor;
      const predictedLabels = Array.from(predicted.argMax(1).dataSync());
      predicted.dispose();
      const matrix = Array.from({ length: 10 }, () => Array(10).fill(0));
      valSamples.forEach((sample, index) => {
        const predictedLabel = Number(predictedLabels[index] ?? 0);
        matrix[sample.label][predictedLabel] += 1;
      });
      setConfusion(matrix);
      setSamples(
        valSamples.slice(0, 8).map((sample, index) => ({
          trueLabel: sample.label,
          predicted: Number(predictedLabels[index] ?? 0),
          values: sample.values,
        })),
      );

      xs.dispose();
      ys.dispose();
      vxs.dispose();
      vys.dispose();
      setStep(3);
    } catch {
      setError(t("trainer.trainError"));
      setTraining(false);
    } finally {
      setTraining(false);
    }
  }

  async function saveModel() {
    const model = modelRef.current;
    if (!model || accuracy === null) return;
    setError("");
    try {
      const key = `indexeddb://glyph-${Date.now()}`;
      await model.save(key);
      localStorage.setItem(
        "glyph_latest_model",
        JSON.stringify({
          key,
          name: modelName,
          accuracy,
          preset: mode === "advanced" ? "custom" : preset,
          params,
          datasetSize,
        }),
      );
      setSaved(true);
    } catch {
      setError(t("trainer.saveError"));
    }
  }

  async function enterBoard() {
    if (accuracy === null) return;
    try {
      const response = await fetch("/api/models", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: modelName,
          preset: mode === "advanced" ? "custom" : preset,
          params,
          datasetSize,
          accuracy,
        }),
      });
      if (!response.ok) throw new Error("model");
      setEntered(true);
    } catch {
      setError(t("trainer.saveError"));
    }
  }

  const tabs = [t("trainer.data"), t("trainer.model"), t("trainer.train"), t("trainer.results")];

  return (
    <main className="field field--mint trainer-page">
      <div className="trainer-wrap">
        <ConsentBanner />
        <header className="trainer-head">
          <p className="label">{t("brand.tagline")}</p>
          <h1 className="display">{t("trainer.title")}</h1>
          <p className="trainer-sub">{t("trainer.sub")}</p>
        </header>

        <nav className="trainer-steps" aria-label={t("trainer.title")}>
          {tabs.map((label, index) => (
            <button
              key={label}
              type="button"
              className={`trainer-step ${step === index ? "is-active" : ""} ${index < step ? "is-done" : ""}`}
              onClick={() => setStep(index)}
              disabled={index === 3 && accuracy === null}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              {label}
            </button>
          ))}
        </nav>

        {step === 0 ? (
          <section className="trainer-panel">
            <div className="trainer-panel__head">
              <h2>{t("trainer.yourData")}</h2>
              <span className="chip">{loadingData ? t("common.loading") : t("trainer.userSamples", { count: userTotal })}</span>
            </div>
            <div className="trainer-dataset-grid">
              {Array.from({ length: 10 }, (_, digit) => (
                <div className="trainer-dataset-cell" key={digit}>
                  <span className="trainer-dataset-digit">{digit}</span>
                  <span className="trainer-dataset-count">{countMap.get(digit) ?? 0}</span>
                </div>
              ))}
            </div>
            <p className="caption">{t("home.datasetHint")}</p>
            <div className="trainer-choice">
              <label className="trainer-check">
                <input type="checkbox" checked={useStarter} onChange={(event) => setUseStarter(event.target.checked)} />
                <span>
                  <strong>{t("trainer.starter")}</strong>
                  <small>{t("trainer.starterDesc")}</small>
                </span>
              </label>
              <span className="chip">{starterLoading ? t("common.loading") : t("trainer.starterCount", { count: starter.length })}</span>
            </div>
            <div className="trainer-actions">
              <Link className="btn" href="/app/play">{t("trainer.drawMore")} →</Link>
              <button className="btn btn--primary" type="button" onClick={() => setStep(1)}>{t("common.continue")}</button>
            </div>
          </section>
        ) : null}

        {step === 1 ? (
          <section className="trainer-panel">
            <div className="trainer-panel__head">
              <h2>{t("trainer.model")}</h2>
              <div className="segmented" role="group" aria-label={t("trainer.model")}>
                <button type="button" aria-pressed={mode === "basic"} onClick={() => setMode("basic")}>{t("trainer.basic")}</button>
                <button type="button" aria-pressed={mode === "advanced"} onClick={() => setMode("advanced")}>{t("trainer.advanced")}</button>
              </div>
            </div>

            {mode === "basic" ? (
              <>
                <div className="trainer-presets">
                  {([
                    ["seedling", t("trainer.seedling"), t("trainer.seedlingNote")],
                    ["lab", t("trainer.lab"), t("trainer.labNote")],
                    ["wide", t("trainer.wide"), t("trainer.wideNote")],
                  ] as const).map(([value, label, note]) => (
                    <button
                      key={value}
                      type="button"
                      className={`trainer-preset ${preset === value ? "is-selected" : ""}`}
                      onClick={() => setPreset(value)}
                      aria-pressed={preset === value}
                    >
                      <strong>{label}</strong>
                      <span>{note}</span>
                      <small>{value === "wide" ? "~250k" : value === "lab" ? "~60k" : "~3k"} {t("common.params")}</small>
                    </button>
                  ))}
                </div>
                <div className="trainer-row">
                  <label className="trainer-field">
                    <span>{t("trainer.epochs")}</span>
                    <input type="number" min={1} max={20} value={epochs} onChange={(event) => setEpochs(Math.max(1, Math.min(20, Number(event.target.value))))} />
                  </label>
                  <label className="trainer-check trainer-check--inline">
                    <input type="checkbox" checked={warm} onChange={(event) => setWarm(event.target.checked)} />
                    <span><strong>{t("trainer.warm")}</strong><small>{t("trainer.warmDesc")}</small></span>
                  </label>
                </div>
              </>
            ) : (
              <>
                <p className="caption">{t("trainer.advancedNote")}</p>
                <div className="trainer-layers">
                  {advanced.layers.map((layer) => (
                    <div className="trainer-layer" key={layer.id}>
                      <span className="trainer-layer__type">{layer.type === "conv" ? "Conv2D" : "Dense"}</span>
                      {layer.type === "conv" ? (
                        <>
                          <label>{t("trainer.filters")} <input type="number" min={2} max={64} value={layer.filters} onChange={(event) => updateLayer(layer.id, { filters: Number(event.target.value) })} /></label>
                          <label>{t("trainer.kernel")} <input type="number" min={3} max={7} step={2} value={layer.kernel} onChange={(event) => updateLayer(layer.id, { kernel: Number(event.target.value) })} /></label>
                        </>
                      ) : (
                        <label>{t("trainer.dense")} <input type="number" min={4} max={256} value={layer.units} onChange={(event) => updateLayer(layer.id, { units: Number(event.target.value) })} /></label>
                      )}
                      <button type="button" className="link" onClick={() => removeLayer(layer.id)}>{t("trainer.remove")}</button>
                    </div>
                  ))}
                </div>
                <div className="trainer-actions trainer-actions--start">
                  <button className="btn" type="button" onClick={() => addLayer("conv")}>{t("trainer.addConv")}</button>
                  <button className="btn" type="button" onClick={() => addLayer("dense")}>{t("trainer.addDense")}</button>
                </div>
                <div className="trainer-grid-2">
                  <label className="trainer-field"><span>{t("trainer.lr")}</span><input type="number" min={0.0001} max={0.1} step={0.0001} value={advanced.lr} onChange={(event) => setAdvanced((current) => ({ ...current, lr: Number(event.target.value) }))} /></label>
                  <label className="trainer-field"><span>{t("trainer.batch")}</span><input type="number" min={8} max={128} step={8} value={advanced.batch} onChange={(event) => setAdvanced((current) => ({ ...current, batch: Number(event.target.value) }))} /></label>
                  <label className="trainer-field"><span>{t("trainer.epochs")}</span><input type="number" min={1} max={20} value={epochs} onChange={(event) => setEpochs(Number(event.target.value))} /></label>
                  <label className="trainer-field"><span>{t("trainer.optimizer")}</span><select value={advanced.optimizer} onChange={(event) => setAdvanced((current) => ({ ...current, optimizer: event.target.value as Advanced["optimizer"] }))}><option value="adam">Adam</option><option value="sgd">SGD</option><option value="rmsprop">RMSprop</option></select></label>
                  <label className="trainer-field"><span>{t("trainer.dropout")}</span><input type="number" min={0} max={0.8} step={0.05} value={advanced.dropout} onChange={(event) => setAdvanced((current) => ({ ...current, dropout: Number(event.target.value) }))} /></label>
                </div>
              </>
            )}

            <div className="trainer-actions">
              <button className="btn" type="button" onClick={() => setStep(0)}>{t("common.back")}</button>
              <button className="btn btn--primary" type="button" onClick={() => void train()} disabled={training}>
                {t("trainer.startTrain")} →
              </button>
            </div>
          </section>
        ) : null}

        {step === 2 ? (
          <section className="trainer-panel trainer-training">
            <div className="trainer-panel__head">
              <h2>{training ? t("trainer.training") : t("trainer.done")}</h2>
              <span className="chip">{t("trainer.backend")}: {backend}</span>
            </div>
            <div className="trainer-oracle">
              <img src="/brand/mascot/svg/B4-expression-scanning.svg" alt="" width={120} height={120} />
              <div>
                <p className="label">{t("trainer.datasetSize")}</p>
                <p className="trainer-big-number">{datasetSize}</p>
                <p className="caption">{history.loss.length > 0 ? t("trainer.epochProgress", { n: history.loss.length, total: epochs }) : t("trainer.ready")}</p>
              </div>
            </div>
            <div className="trainer-charts">
              <LineChart values={history.acc} other={history.valAcc} color="var(--green)" otherColor="var(--ink)" label={t("trainer.accuracy")} />
              <LineChart values={history.loss} other={history.valLoss} color="var(--coral)" otherColor="var(--ink)" label={t("trainer.loss")} />
            </div>
            {training ? (
              <button className="btn" type="button" onClick={() => { cancelRef.current = true; }}>{t("trainer.cancel")}</button>
            ) : accuracy !== null ? (
              <button className="btn btn--primary" type="button" onClick={() => setStep(3)}>{t("common.continue")}</button>
            ) : null}
          </section>
        ) : null}

        {step === 3 && accuracy !== null ? (
          <section className="trainer-panel">
            <div className="trainer-panel__head">
              <h2>{t("trainer.done")}</h2>
              <span className="chip">{Math.round(accuracy * 100)}% {t("common.accuracy")}</span>
            </div>

            <div className="trainer-result-grid">
              <div className="trainer-model-card">
                <span className="label">{t("trainer.best")}</span>
                <strong className="trainer-big-number">{Math.round(accuracy * 100)}%</strong>
                <p className="caption">{t("trainer.params")}: {params.toLocaleString("en-US")} · {t("trainer.samples", { count: datasetSize })}</p>
                <p className="caption">{t("trainer.boardNote")}</p>
              </div>
              <div className="trainer-charts">
                <LineChart values={history.acc} other={history.valAcc} color="var(--green)" otherColor="var(--ink)" label={t("trainer.accuracy")} />
                <LineChart values={history.loss} other={history.valLoss} color="var(--coral)" otherColor="var(--ink)" label={t("trainer.loss")} />
              </div>
            </div>

            <div className="trainer-grid-2 trainer-grid-2--results">
              <div className="trainer-confusion">
                <p className="label">{t("trainer.confusion")}</p>
                <div className="trainer-confusion__grid">
                  {confusion.map((row, trueLabel) => (
                    <div className="trainer-confusion__row" key={trueLabel}>
                      {row.map((value, predicted) => (
                        <span
                          key={predicted}
                          className={trueLabel === predicted ? "is-correct" : value > 0 ? "is-wrong" : ""}
                          title={`${trueLabel} → ${predicted}: ${value}`}
                        >
                          {value > 0 ? value : ""}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <div className="trainer-predictions">
                <p className="label">{t("trainer.predictions")}</p>
                <div className="trainer-predictions__grid">
                  {samples.map((sample, index) => (
                    <div className="trainer-prediction-tile" key={index}>
                      <canvas
                        width={28}
                        height={28}
                        ref={(canvas) => {
                          if (!canvas) return;
                          const context = canvas.getContext("2d");
                          if (!context) return;
                          const image = context.createImageData(28, 28);
                          sample.values.forEach((value, pixel) => {
                            image.data[pixel * 4] = value * 255;
                            image.data[pixel * 4 + 1] = value * 255;
                            image.data[pixel * 4 + 2] = value * 255;
                            image.data[pixel * 4 + 3] = 255;
                          });
                          context.putImageData(image, 0, 0);
                        }}
                      />
                      <span className={sample.trueLabel === sample.predicted ? "is-correct" : "is-wrong"}>
                        {sample.trueLabel} → {sample.predicted}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="trainer-save">
              <label className="trainer-field">
                <span>{t("trainer.modelName")}</span>
                <input value={modelName} onChange={(event) => setModelName(event.target.value.slice(0, 60))} />
              </label>
              <button className="btn" type="button" onClick={() => void saveModel()} disabled={saved}>{saved ? t("trainer.saved") : t("trainer.save")}</button>
              <button className="btn btn--primary" type="button" onClick={() => void enterBoard()} disabled={entered}>{entered ? t("trainer.entered") : t("trainer.enterBoard")}</button>
            </div>
            {entered ? <p className="caption">{t("trainer.boardNote")}</p> : null}
          </section>
        ) : null}

        {step === 0 && !loadingData && userTotal === 0 ? (
          <p className="trainer-empty">{t("trainer.needMore")} <Link className="link" href="/app/play">{t("trainer.drawMore")} →</Link></p>
        ) : null}

        {error ? <p className="auth-error">{error}</p> : null}

        {accuracy !== null ? (
          <section className="trainer-panel trainer-test-panel">
            <div className="trainer-panel__head">
              <h2>{t("trainer.test")}</h2>
              <span className="chip">{t("trainer.testHint")}</span>
            </div>
            <TestPad t={t} getModel={() => modelRef.current} hasModel={accuracy !== null} />
          </section>
        ) : null}
      </div>
    </main>
  );
}
