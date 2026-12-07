"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/I18nProvider";
import { challengeCopy } from "@/lib/challenge-copy";
import { learnPlanQuery } from "@/lib/challenge-learn-plan";
import { isRtl } from "@/lib/i18n";

const SIZE = 560;
const TRAIN_PER_CLASS = 15;
const TEST_PER_CLASS = 5;
const STORAGE_KEY = "glyph_forgetting_challenge_v2";

type Point = [number, number];
type Stroke = Point[];
type Bbox = { x: number; y: number; w: number; h: number };
type Quality = { ink: number; bbox: Bbox; ok: boolean; kind: "good" | "tooLittle" | "tooMuch" | "tooSmall" | "tooBig" };
type Prompt = { digit: number; split: "train" | "test" };
type Sample = { id?: string; digit: number; slot?: number; split: "train" | "test"; values: number[] };
type Scores = { zero: number; one: number; two: number; three: number };
type ChallengePlan = {
  digits: number[];
  oldPair: number[];
  newPair: number[];
};
type Phase =
  | "collectA"
  | "reviewA"
  | "trainA"
  | "resultA"
  | "collectB"
  | "reviewB"
  | "trainB"
  | "reveal"
  | "repair"
  | "debrief";

function slotFor(digit: number, oldPair: number[], newPair: number[]): number {
  const old = oldPair.indexOf(digit);
  if (old >= 0) return old;
  const fresh = newPair.indexOf(digit);
  return fresh >= 0 ? fresh + 2 : digit;
}

const makeQueue = (digits: number[]): Prompt[] =>
  digits.flatMap((digit) => [
    ...Array.from({ length: TRAIN_PER_CLASS }, () => ({ digit, split: "train" as const })),
    ...Array.from({ length: TEST_PER_CLASS }, () => ({ digit, split: "test" as const })),
  ]);


function measure(canvas: HTMLCanvasElement, digit: number): Quality | null {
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
  const minWidth = digit === 1 ? 30 : 140;
  const ok = ink >= 0.03 && ink <= 0.35 && w >= minWidth && h >= 140 && w <= 504 && h <= 504;
  let kind: Quality["kind"] = "good";
  if (ink < 0.03) kind = "tooLittle";
  else if (ink > 0.35) kind = "tooMuch";
  else if (w < minWidth || h < 140) kind = "tooSmall";
  else if (w > 504 || h > 504) kind = "tooBig";
  return { ink, bbox: { x: minX, y: minY, w, h }, ok, kind };
}

function drawStrokes(context: CanvasRenderingContext2D, strokes: Stroke[], size: number) {
  const scale = size / SIZE;
  context.fillStyle = "#000000";
  context.fillRect(0, 0, size, size);
  context.strokeStyle = "#FFF8E7";
  context.fillStyle = "#FFF8E7";
  context.lineWidth = 34 * scale;
  context.lineCap = "round";
  context.lineJoin = "round";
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
}

function renderPng(strokes: Stroke[], size: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return "";
  drawStrokes(context, strokes, size);
  return canvas.toDataURL("image/png");
}

function values28(strokes: Stroke[]): number[] {
  const canvas = document.createElement("canvas");
  canvas.width = 28;
  canvas.height = 28;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return new Array(784).fill(0);
  drawStrokes(context, strokes, 28);
  const data = context.getImageData(0, 0, 28, 28).data;
  const values = new Array<number>(784);
  for (let i = 0; i < values.length; i += 1) values[i] = data[i * 4] / 255;
  return values;
}

async function prepareBackend(tf: typeof import("@tensorflow/tfjs")) {
  try {
    await import("@tensorflow/tfjs-backend-webgpu");
    const ok = await tf.setBackend("webgpu");
    await tf.ready();
    if (ok) return;
  } catch {
    // WebGPU is optional; fall back to CPU.
  }
  await tf.setBackend("cpu");
  await tf.ready();
}

function buildModel(tf: typeof import("@tensorflow/tfjs")) {
  const model = tf.sequential();
  model.add(
    tf.layers.dense({
      inputShape: [784],
      units: 64,
      activation: "relu",
      kernelInitializer: tf.initializers.glorotUniform({ seed: 7 }),
      biasInitializer: "zeros",
    }),
  );
  model.add(
    tf.layers.dense({
      units: 32,
      activation: "relu",
      kernelInitializer: tf.initializers.glorotUniform({ seed: 8 }),
      biasInitializer: "zeros",
    }),
  );
  model.add(
    tf.layers.dense({
      units: 4,
      activation: "softmax",
      kernelInitializer: tf.initializers.glorotUniform({ seed: 9 }),
      biasInitializer: "zeros",
    }),
  );
  model.compile({
    optimizer: tf.train.adam(0.001),
    loss: "categoricalCrossentropy",
    metrics: ["accuracy"],
  });
  return model;
}

async function fitRows(
  tf: typeof import("@tensorflow/tfjs"),
  model: import("@tensorflow/tfjs").LayersModel,
  rows: Sample[],
  epochs: number,
) {
  const xs = tf.tensor2d(rows.map((row) => row.values));
  const ys = tf.oneHot(tf.tensor1d(rows.map((row) => row.slot ?? row.digit), "int32"), 4);
  const batchSize = 16;
  for (let epoch = 0; epoch < epochs; epoch += 1) {
    for (let start = 0; start < rows.length; start += batchSize) {
      const count = Math.min(batchSize, rows.length - start);
      const bx = xs.slice([start, 0], [count, 784]);
      const by = ys.slice([start, 0], [count, 4]);
      await model.trainOnBatch(bx, by);
      bx.dispose();
      by.dispose();
    }
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  xs.dispose();
  ys.dispose();
}

async function accuracyFor(
  tf: typeof import("@tensorflow/tfjs"),
  model: import("@tensorflow/tfjs").LayersModel,
  rows: Sample[],
  slot: number,
): Promise<number> {
  const tests = rows.filter((row) => (row.slot ?? row.digit) === slot);
  if (tests.length === 0) return 0;
  const xs = tf.tensor2d(tests.map((row) => row.values));
  const predicted = model.predict(xs) as import("@tensorflow/tfjs").Tensor;
  const labels = Array.from(predicted.argMax(1).dataSync());
  predicted.dispose();
  xs.dispose();
  const correct = tests.reduce((sum, row, index) => sum + (Number(labels[index]) === slot ? 1 : 0), 0);
  return correct / tests.length;
}

async function evaluateAll(
  tf: typeof import("@tensorflow/tfjs"),
  model: import("@tensorflow/tfjs").LayersModel,
  rows: Sample[],
): Promise<Scores> {
  return {
    zero: await accuracyFor(tf, model, rows, 0),
    one: await accuracyFor(tf, model, rows, 1),
    two: await accuracyFor(tf, model, rows, 2),
    three: await accuracyFor(tf, model, rows, 3),
  };
}

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function SampleThumb({ values, label }: { values: number[]; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const image = context.createImageData(28, 28);
    for (let i = 0; i < 784; i += 1) {
      const value = Math.round((values[i] ?? 0) * 255);
      image.data[i * 4] = value;
      image.data[i * 4 + 1] = value;
      image.data[i * 4 + 2] = value;
      image.data[i * 4 + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  }, [values]);
  return (
    <canvas
      ref={ref}
      width={28}
      height={28}
      style={{ width: 72, height: 72, display: "block", background: "#000", imageRendering: "pixelated", border: "2px solid var(--ink)" }}
      aria-label={label}
    />
  );
}

export default function ForgettingRoomPage() {
  const locale = useLocale();
  const copy = challengeCopy(locale);
  const dir = isRtl(locale) ? "rtl" : "ltr";
  const startError = copy.room.startError;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const strokeRef = useRef<Stroke>([]);
  const strokesRef = useRef<Stroke[]>([]);
  const pointerRef = useRef("mouse");
  const startedAtRef = useRef(0);
  const qualityRef = useRef<Quality | null>(null);
  const savingRef = useRef(false);
  const autoSaveRef = useRef<number | null>(null);
  const saveRef = useRef<() => void>(() => {});
  const modelRef = useRef<import("@tensorflow/tfjs").LayersModel | null>(null);

  const [runId, setRunId] = useState("");
  const [challenge, setChallenge] = useState<ChallengePlan | null>(null);
  const readingQuery = challenge ? learnPlanQuery(challenge) : "";
  const [phase, setPhase] = useState<Phase>("collectA");
  const [index, setIndex] = useState(0);
  const [quality, setQuality] = useState<Quality | null>(null);
  const [hasInk, setHasInk] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [samples, setSamples] = useState<Sample[]>([]);
  const [training, setTraining] = useState(false);
  const [resultA, setResultA] = useState<{ zero: number; one: number } | null>(null);
  const [resultB, setResultB] = useState<Scores | null>(null);
  const [repairResult, setRepairResult] = useState<{ before: Scores; after: Scores } | null>(null);
  const [relabeling, setRelabeling] = useState<string | null>(null);
  const [grid, setGrid] = useState(true);

  const oldPair = challenge?.oldPair ?? [0, 1];
  const newPair = challenge?.newPair ?? [2, 3];
  const queueA = makeQueue(oldPair);
  const queueB = makeQueue(newPair);
  const activeQueue = phase === "collectB" ? queueB : queueA;
  const stage = phase === "collectB" ? "B" : "A";
  const current = activeQueue[Math.min(index, activeQueue.length - 1)];
  const lesson = phase === "collectB" || phase === "reviewB" || phase === "trainB" || phase === "reveal" || phase === "repair" || phase === "debrief" ? "B" : "A";
  const overallDone = samples.length;

  useEffect(() => {
    let cancelled = false;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          runId?: string;
          phase?: Phase;
          index?: number;
          samples?: Sample[];
          resultA?: { zero: number; one: number } | null;
          resultB?: Scores | null;
          repairResult?: { before: Scores; after: Scores } | null;
          challenge?: ChallengePlan | null;
        };
        if (parsed.runId && Array.isArray(parsed.samples)) {
          const validPhases: Phase[] = [
            "collectA",
            "reviewA",
            "trainA",
            "resultA",
            "collectB",
            "reviewB",
            "trainB",
            "reveal",
            "repair",
            "debrief",
          ];
          const restored = {
            runId: parsed.runId,
            phase: parsed.phase && validPhases.includes(parsed.phase) ? parsed.phase : "collectA",
            index: Math.max(0, parsed.index ?? 0),
            samples: parsed.samples,
            resultA: parsed.resultA ?? null,
            resultB: parsed.resultB ?? null,
            repairResult: parsed.repairResult ?? null,
            challenge: parsed.challenge ?? { digits: [0, 1, 2, 3], oldPair: [0, 1], newPair: [2, 3] },
          } as const;
          queueMicrotask(() => {
            if (cancelled) return;
            setRunId(restored.runId);
            setPhase(restored.phase);
            setIndex(restored.index);
            setSamples(restored.samples);
            setResultA(restored.resultA);
            setResultB(restored.resultB);
            setRepairResult(restored.repairResult);
            setChallenge(restored.challenge);
          });
          return () => {
            cancelled = true;
          };
        }
      }
    } catch {
      // fall through to a new run
    }

    let pending: ChallengePlan | null = null;
    try {
      const raw = window.sessionStorage.getItem("glyph_forgetting_pending_plan");
      if (raw) pending = JSON.parse(raw) as ChallengePlan;
    } catch {
      pending = null;
    }

    fetch("/api/challenges/the-forgetting/run", {
      method: "POST",
      headers: pending ? { "content-type": "application/json" } : undefined,
      body: pending ? JSON.stringify({ digits: pending.digits }) : undefined,
    })
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return;
        if (!data?.run) throw new Error("run");
        setRunId(data.run);
        setChallenge(
          data.plan ?? pending ?? { digits: [0, 1, 2, 3], oldPair: [0, 1], newPair: [2, 3] },
        );
        window.sessionStorage.removeItem("glyph_forgetting_pending_plan");
      })
      .catch(() => {
        if (!cancelled) setError(startError);
      });
    return () => {
      cancelled = true;
    };
  }, [startError]);

  useEffect(() => {
    if (!runId) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ runId, phase, index, samples, resultA, resultB, repairResult, challenge }),
      );
    } catch {
      // The server copy still exists if storage is unavailable.
    }
  }, [runId, phase, index, samples, resultA, resultB, repairResult, challenge]);

  useEffect(
    () => () => {
      if (autoSaveRef.current !== null) window.clearTimeout(autoSaveRef.current);
      modelRef.current?.dispose();
      modelRef.current = null;
    },
    [],
  );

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

  const cancelAuto = useCallback(() => {
    if (autoSaveRef.current !== null) {
      window.clearTimeout(autoSaveRef.current);
      autoSaveRef.current = null;
    }
  }, []);

  function pointFromEvent(event: React.PointerEvent<HTMLCanvasElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return [
      ((event.clientX - rect.left) / rect.width) * SIZE,
      ((event.clientY - rect.top) / rect.height) * SIZE,
    ];
  }

  function onPointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!current || saving) return;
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
    if (!canvas || !current) return;
    const next = measure(canvas, current.digit);
    qualityRef.current = next;
    setQuality(next);
    if (next?.ok && runId) {
      cancelAuto();
      autoSaveRef.current = window.setTimeout(() => {
        saveRef.current();
      }, 1000);
    }
  }

  function undo() {
    if (saving) return;
    cancelAuto();
    strokesRef.current = strokesRef.current.slice(0, -1);
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !current) return;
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
    const next = measure(canvas, current.digit);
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

  async function save() {
    const currentQuality = qualityRef.current;
    if (!runId || !currentQuality?.ok || savingRef.current || !current) return;
    cancelAuto();
    savingRef.current = true;
    setSaving(true);
    setError("");

    const strokes = strokesRef.current;
    const values = values28(strokes);
    try {
      const response = await fetch("/api/challenges/the-forgetting/samples", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          runId,
          digit: current.digit,
          split: current.split,
          stage,
          strokes,
          inkRatio: currentQuality.ink,
          bbox: currentQuality.bbox,
          strokeWidth: 34,
          durationMs: Math.max(0, Date.now() - startedAtRef.current),
          pointerType: pointerRef.current,
          image28: renderPng(strokes, 28),
          image112: renderPng(strokes, 112),
        }),
      });
      const saved = (await response.json().catch(() => ({}))) as { sampleId?: string };
      if (!response.ok || !saved.sampleId) throw new Error("save_failed");

      setSamples((currentSamples) => [
        ...currentSamples,
        { id: saved.sampleId, digit: current.digit, slot: slotFor(current.digit, oldPair, newPair), split: current.split, values },
      ]);
      if (index >= activeQueue.length - 1) {
        setPhase(phase === "collectB" ? "reviewB" : "reviewA");
      } else {
        setIndex((value) => value + 1);
        resetCanvas();
      }
    } catch {
      setError(copy.room.saveError);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  useEffect(() => {
    saveRef.current = () => {
      void save();
    };
  });

  async function trainA() {
    if (training || samples.length === 0) return;
    setTraining(true);
    setError("");
    try {
      const tf = await import("@tensorflow/tfjs");
      await prepareBackend(tf);
      const trainRows = samples.filter((sample) => sample.split === "train" && oldPair.includes(sample.digit));
      const testRows = samples.filter((sample) => sample.split === "test");
      if (trainRows.length === 0 || testRows.length === 0) throw new Error("missing_split");

      modelRef.current?.dispose();
      const model = buildModel(tf);
      await fitRows(tf, model, trainRows, 30);
      modelRef.current = model;
      setResultA({
        zero: await accuracyFor(tf, model, testRows, 0),
        one: await accuracyFor(tf, model, testRows, 1),
      });
      setPhase("resultA");
    } catch {
      setError(copy.room.train.fail);
    } finally {
      setTraining(false);
    }
  }

  async function trainB() {
    if (training || samples.length === 0) return;
    setTraining(true);
    setError("");
    try {
      const tf = await import("@tensorflow/tfjs");
      await prepareBackend(tf);
      const trainA = samples.filter((sample) => sample.split === "train" && oldPair.includes(sample.digit));
      const trainB = samples.filter((sample) => sample.split === "train" && newPair.includes(sample.digit));
      const testRows = samples.filter((sample) => sample.split === "test");
      if (trainA.length === 0 || trainB.length === 0 || testRows.length === 0) throw new Error("missing_split");

      // A refresh after Lesson A loses the in-memory model. Rebuild it from
      // the saved samples before continuing with Lesson B.
      let model = modelRef.current;
      if (!model) {
        model = buildModel(tf);
        await fitRows(tf, model, trainA, 30);
        modelRef.current = model;
      }
      await fitRows(tf, model, trainB, 30);
      setResultB(await evaluateAll(tf, model, testRows));
      setPhase("reveal");
    } catch {
      setError(copy.room.train.fail);
    } finally {
      setTraining(false);
    }
  }

  async function repair() {
    if (training || samples.length === 0) return;
    setTraining(true);
    setError("");
    try {
      const tf = await import("@tensorflow/tfjs");
      await prepareBackend(tf);
      const trainA = samples.filter((sample) => sample.split === "train" && oldPair.includes(sample.digit));
      const trainB = samples.filter((sample) => sample.split === "train" && newPair.includes(sample.digit));
      const testRows = samples.filter((sample) => sample.split === "test");
      if (trainA.length === 0 || trainB.length === 0 || testRows.length === 0) throw new Error("missing_split");

      let model = modelRef.current;
      if (!model) {
        model = buildModel(tf);
        await fitRows(tf, model, trainA, 30);
        await fitRows(tf, model, trainB, 30);
        modelRef.current = model;
      }

      const before = resultB ?? (await evaluateAll(tf, model, testRows));
      const replay = [
        ...trainB,
        ...oldPair.flatMap((digit) => trainA.filter((sample) => sample.digit === digit).slice(0, 8)),
      ];
      await fitRows(tf, model, replay, 15);
      const after = await evaluateAll(tf, model, testRows);
      setRepairResult({ before, after });
      setPhase("repair");
    } catch {
      setError(copy.room.reveal.fail);
    } finally {
      setTraining(false);
    }
  }

  async function relabelSample(sample: Sample, digit: number) {
    if (!sample.id || relabeling) return;
    setRelabeling(sample.id);
    setError("");
    try {
      const response = await fetch("/api/challenges/the-forgetting/samples", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sampleId: sample.id, digit }),
      });
      if (!response.ok) throw new Error("relabel_failed");
      setSamples((currentSamples) =>
        currentSamples.map((item) =>
          item.id === sample.id ? { ...item, digit, slot: slotFor(digit, oldPair, newPair) } : item,
        ),
      );
    } catch {
      setError(copy.room.review.error);
    } finally {
      setRelabeling(null);
    }
  }

  const currentQuality = quality;
  const classProgress = (digit: number) => {
    const total = TRAIN_PER_CLASS + TEST_PER_CLASS;
    const done = samples.filter((sample) => sample.digit === digit).length;
    return `${done}/${total}`;
  };

  if (phase === "collectA" || phase === "collectB") {
    return (
      <main className="field field--lavender play-page" dir={dir} lang={locale}>
        <div className="play-content" style={{ textAlign: dir === "rtl" ? "right" : "left" }}>
          <div className="play-hud">
            <div className="hud">
              <div style={{ flex: 1 }}>
                <p className="label">
                  {copy.room.lessonLabel(lesson as "A" | "B")} · {copy.room.counter(index + 1, activeQueue.length)} ·{" "}
                  {classProgress(current.digit)} · {copy.room.total(overallDone)}
                </p>
                <div className="slots" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, i) => {
                    const done = Math.floor(((index + 1) / activeQueue.length) * 10);
                    return (
                      <span
                        key={i}
                        className={`slot ${i < done ? "slot--done" : ""} ${i === done ? "slot--current" : ""}`}
                      />
                    );
                  })}
                </div>
              </div>
              <span className="chip">{current.split === "test" ? copy.room.testChip : copy.room.trainChip}</span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Image
              src="/brand/mascot/png/B4-expression-scanning-256.png"
              alt="ORACLE"
              width={62}
              height={62}
              style={{ flex: "0 0 62px" }}
            />
            <h1 className="play-prompt" style={{ margin: 0 }}>{copy.room.draw(current.digit)}</h1>
          </div>
          <p className="caption" style={{ margin: 0 }}>
            {current.split === "test"
              ? copy.room.testHint
              : copy.room.trainingExample(
                  samples.filter((sample) => sample.digit === current.digit && sample.split === "train").length + 1,
                  TRAIN_PER_CLASS,
                )}
          </p>

          {!runId && !error ? <p className="caption">{copy.room.starting}</p> : null}
          {error ? <p className="auth-error">{error}</p> : null}

          <div className="canvas-frame">
            <div className="canvas-wrap">
              <div className={`canvas-gridlines ${grid ? "on" : ""}`} aria-hidden="true" />
              <canvas
                ref={canvasRef}
                width={SIZE}
                height={SIZE}
                aria-label={copy.room.draw(current.digit)}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />
              {!hasInk ? <span className="canvas-hint">{copy.room.draw(current.digit)}</span> : null}
            </div>
          </div>

          <div className="card quality-card">
            <div className="quality-head">
              <span className="label">{copy.room.quality}</span>
              <strong style={{ fontSize: 15 }}>
                {currentQuality ? (currentQuality.ok ? copy.room.ready : copy.room.adjust) : copy.room.waiting}
              </strong>
            </div>
            <div className="quality-blocks" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i} className={currentQuality?.ok && i < 8 ? "on" : ""} />
              ))}
            </div>
            <p>
              {currentQuality
                ? currentQuality.ok
                  ? copy.room.ink(
                      Math.round(currentQuality.ink * 100),
                      Math.round((Math.max(currentQuality.bbox.w, currentQuality.bbox.h) / SIZE) * 100),
                    )
                  : currentQuality.kind === "tooLittle"
                    ? copy.room.tooLittle
                    : currentQuality.kind === "tooMuch"
                      ? copy.room.tooMuch
                      : currentQuality.kind === "tooSmall"
                        ? copy.room.tooSmall
                        : copy.room.tooBig
                : copy.room.autoHint}
            </p>
          </div>

          <div className="playbar">
            <button type="button" className="icon-btn" onClick={undo} disabled={saving || !hasInk} aria-label={copy.room.undo}>
              <Image src="/icons/undo.svg" alt="" width={24} height={24} unoptimized />
            </button>
            <button type="button" className="icon-btn" onClick={clear} disabled={saving || !hasInk} aria-label={copy.room.clear}>
              <Image src="/icons/clear.svg" alt="" width={24} height={24} unoptimized />
            </button>
            <button
              type="button"
              className={`icon-btn ${grid ? "is-on" : ""}`}
              onClick={() => setGrid((value) => !value)}
              aria-label={copy.room.grid}
              aria-pressed={grid}
            >
              <Image src="/icons/grid.svg" alt="" width={24} height={24} unoptimized />
            </button>
            <button type="button" className="btn btn--primary" onClick={save} disabled={saving || !currentQuality?.ok || !runId}>
              {saving ? copy.room.saving : copy.room.save}
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (phase === "reviewA" || phase === "reviewB") {
    const isA = phase === "reviewA";
    const reviewDigits = isA ? oldPair : newPair;
    const reviewSamples = samples.filter((sample) => reviewDigits.includes(sample.digit));
    const trainCount = reviewSamples.filter((sample) => sample.split === "train").length;
    const testCount = reviewSamples.length - trainCount;
    return (
      <main className="field field--lavender play-page" dir={dir} lang={locale}>
        <div className="app-content" style={{ maxWidth: 1040, textAlign: dir === "rtl" ? "right" : "left" }}>
          <p className="label">{copy.room.review.label(isA ? "A" : "B")}</p>
          <h1 style={{ fontSize: "clamp(38px, 9vw, 64px)", overflowWrap: "anywhere" }}>
            {copy.room.review.title(reviewDigits)}
          </h1>
          <p style={{ maxWidth: 700 }}>{copy.room.review.body}</p>
          <div className="card" style={{ marginTop: 18 }}>
            <div className="row" style={{ gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
              <span className="chip">{copy.room.review.trainingCount(trainCount)}</span>
              <span className="chip">{copy.room.review.testCount(testCount)}</span>
              <span className="chip">{copy.room.review.totalCount(reviewSamples.length)}</span>
            </div>
            {error ? <p className="auth-error">{error}</p> : null}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(112px, 1fr))",
                gap: 10,
              }}
            >
              {reviewSamples.map((sample, index) => {
                const other = reviewDigits.find((digit) => digit !== sample.digit) ?? reviewDigits[0];
                return (
                  <div
                    key={sample.id ?? `${sample.digit}-${sample.split}-${index}`}
                    style={{
                      border: "2px solid var(--ink)",
                      borderRadius: 12,
                      background: sample.split === "test" ? "var(--paper-2)" : "var(--paper)",
                      padding: 8,
                      boxShadow: "var(--shadow-sm)",
                    }}
                  >
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <SampleThumb values={sample.values} label={copy.room.review.thumbnail} />
                      <div>
                        <div style={{ font: "800 26px/1 var(--font-display)" }}>{sample.digit}</div>
                        <div className="label" style={{ margin: 0 }}>
                          {sample.split === "test" ? copy.room.testChip : copy.room.trainChip}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="group-btn"
                      style={{ width: "100%", marginTop: 8, height: 36, fontSize: 12 }}
                      onClick={() => relabelSample(sample, other)}
                      disabled={!sample.id || relabeling === sample.id}
                    >
                      {relabeling === sample.id ? copy.room.review.saving : copy.room.review.relabel(sample.digit, other)}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="row" style={{ gap: 12, flexWrap: "wrap", marginTop: 20 }}>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setPhase(isA ? "trainA" : "trainB");
                            }}
              >
                {copy.room.review.continue}
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (phase === "trainA" || phase === "trainB") {
    const isB = phase === "trainB";
    return (
      <main className="field field--lavender play-page" dir={dir} lang={locale}>
        <div className="app-content" style={{ maxWidth: 760, textAlign: dir === "rtl" ? "right" : "left" }}>
          <p className="label">{copy.room.train.label(isB ? "B" : "A")}</p>
          <h1 style={{ fontSize: "clamp(38px, 9vw, 64px)", overflowWrap: "anywhere" }}>
            {copy.room.train.ready(isB ? "B" : "A", oldPair, newPair)}
          </h1>
          <p style={{ maxWidth: 640 }}>{copy.room.train.body(isB ? "B" : "A", oldPair, newPair)}</p>
          <div className="card" style={{ marginTop: 18 }}>
            <div className="stat-grid">
              <div className="stat-card">
                <p className="label">{copy.room.train.training}</p>
                <div className="stat-value" style={{ fontSize: 30 }}>30</div>
                <div className="stat-delta">{copy.room.train.perDigit}</div>
              </div>
              <div className="stat-card">
                <p className="label">{copy.room.train.test}</p>
                <div className="stat-value" style={{ fontSize: 30 }}>10</div>
                <div className="stat-delta">{copy.room.train.fivePerDigit}</div>
              </div>
              <div className="stat-card">
                <p className="label">{copy.room.train.saved}</p>
                <div className="stat-value" style={{ fontSize: 30 }}>{samples.length}</div>
                <div className="stat-delta">{copy.room.train.samples}</div>
              </div>
            </div>
            {error ? <p className="auth-error">{error}</p> : null}
            <button type="button" className="btn btn--primary" onClick={isB ? trainB : trainA} disabled={training}>
              {training ? copy.room.train.busy : copy.room.train.cta(isB ? "B" : "A", oldPair, newPair)}
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (phase === "resultA" && resultA) {
    return (
      <main className="field field--lavender play-page" dir={dir} lang={locale}>
        <div className="app-content" style={{ maxWidth: 760, textAlign: dir === "rtl" ? "right" : "left" }}>
          <p className="label">{copy.room.result.label}</p>
          <h1 style={{ fontSize: "clamp(38px, 9vw, 64px)", overflowWrap: "anywhere" }}>{copy.room.result.title(oldPair)}</h1>
          <p style={{ maxWidth: 640 }}>{copy.room.result.body(oldPair, newPair)}</p>
          <div className="card" style={{ marginTop: 18 }}>
            <div className="stat-grid">
              <div className="stat-card" style={{ background: "var(--field-yellow)" }}>
                <p className="label">{oldPair[0]}</p>
                <div className="stat-value">{pct(resultA.zero)}</div>
                <div className="stat-delta">{copy.room.result.accuracy}</div>
              </div>
              <div className="stat-card" style={{ background: "var(--field-lavender)" }}>
                <p className="label">{oldPair[1]}</p>
                <div className="stat-value">{pct(resultA.one)}</div>
                <div className="stat-delta">{copy.room.result.accuracy}</div>
              </div>
            </div>
            <div className="row" style={{ gap: 12, flexWrap: "wrap", marginTop: 18 }}>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  const bDone = samples.filter((sample) => newPair.includes(sample.digit)).length;
                  setPhase(bDone >= queueB.length ? "trainB" : "collectB");
                  setIndex(0);
                  resetCanvas();
                            }}
              >
                {copy.room.result.continueB}
              </button>
              <Link className="btn" href="/app/challenges/the-forgetting">
                {copy.room.result.back}
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (phase === "reveal" && resultB) {
    const oldScores = [
      { digit: oldPair[0], score: resultB.zero },
      { digit: oldPair[1], score: resultB.one },
    ];
    const lost = oldScores.filter((item) => item.score < 0.5).map((item) => item.digit);
    const kept = oldScores.filter((item) => item.score >= 0.5).map((item) => item.digit);
    const forgotBoth = lost.length === 2;
    const forgotOne = lost.length === 1;
    const cards = [
      { digit: oldPair[0], score: resultB.zero, old: true },
      { digit: oldPair[1], score: resultB.one, old: true },
      { digit: newPair[0], score: resultB.two, old: false },
      { digit: newPair[1], score: resultB.three, old: false },
    ];
    return (
      <main className="field field--lavender play-page" dir={dir} lang={locale}>
        <div className="app-content" style={{ maxWidth: 820, textAlign: dir === "rtl" ? "right" : "left" }}>
          <p className="label">{copy.room.reveal.label}</p>
          <h1 style={{ fontSize: "clamp(38px, 9vw, 64px)", overflowWrap: "anywhere" }}>
            {forgotBoth
              ? copy.room.reveal.gone
              : forgotOne
                ? copy.room.reveal.partial(kept, lost)
                : copy.room.reveal.held}
          </h1>
          <p style={{ maxWidth: 680 }}>
            {forgotBoth
              ? copy.room.reveal.goneBody
              : forgotOne
                ? copy.room.reveal.partialBody
                : copy.room.reveal.heldBody}
          </p>
          <div className="stat-grid" style={{ marginTop: 18 }}>
            {cards.map((card) => (
              <div
                key={card.digit}
                className="stat-card"
                style={{
                  background: card.old ? "var(--paper-2)" : "var(--field-mint)",
                  opacity: card.old ? 0.75 : 1,
                }}
              >
                <p className="label">{card.old ? copy.room.reveal.oldPair : copy.room.reveal.newPair}</p>
                <div className="stat-value" style={{ fontSize: 48 }}>{card.digit}</div>
                <div className="stat-delta">{copy.room.reveal.accuracy(Math.round(card.score * 100))}</div>
              </div>
            ))}
          </div>
          <div className="card" style={{ marginTop: 18 }}>
            <p style={{ marginTop: 0 }}>
              {forgotBoth
                ? copy.room.reveal.explainGone
                : forgotOne
                  ? copy.room.reveal.explainPartial
                  : copy.room.reveal.explainHeld}
            </p>
            {error ? <p className="auth-error">{error}</p> : null}
            <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
              <button type="button" className="btn btn--primary" onClick={repair} disabled={training}>
                {training ? copy.room.reveal.replaying : copy.room.reveal.replay}
              </button>
              <button type="button" className="btn" onClick={() => setPhase("debrief")} disabled={training}>
                {copy.room.reveal.skip}
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (phase === "repair" && repairResult) {
    const oldBefore = (repairResult.before.zero + repairResult.before.one) / 2;
    const oldAfter = (repairResult.after.zero + repairResult.after.one) / 2;
    const improved = oldAfter > oldBefore + 0.05;
    const rows = [
      { label: copy.room.repair.afterB, scores: repairResult.before, old: true },
      { label: copy.room.repair.afterReplay, scores: repairResult.after, old: false },
    ];
    return (
      <main className="field field--lavender play-page" dir={dir} lang={locale}>
        <div className="app-content" style={{ maxWidth: 820, textAlign: dir === "rtl" ? "right" : "left" }}>
          <p className="label">{copy.room.repair.label}</p>
          <h1 style={{ fontSize: "clamp(38px, 9vw, 64px)" }}>
            {improved ? copy.room.repair.helped : copy.room.repair.little}
          </h1>
          <p style={{ maxWidth: 680 }}>
            {improved ? copy.room.repair.bodyHelped : copy.room.repair.bodyLittle}
          </p>
          <div className="card" style={{ marginTop: 18, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: dir === "rtl" ? "right" : "left", padding: 10, borderBottom: "2px solid var(--ink)" }}>{copy.room.repair.state}</th>
                  {(challenge?.digits ?? [0, 1, 2, 3]).map((digit) => (
                    <th key={digit} style={{ textAlign: dir === "rtl" ? "right" : "left", padding: 10, borderBottom: "2px solid var(--ink)" }}>{digit}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <td style={{ padding: 10, borderBottom: "1px solid var(--ink)" }}>{row.label}</td>
                    <td style={{ padding: 10, borderBottom: "1px solid var(--ink)" }}>{pct(row.scores.zero)}</td>
                    <td style={{ padding: 10, borderBottom: "1px solid var(--ink)" }}>{pct(row.scores.one)}</td>
                    <td style={{ padding: 10, borderBottom: "1px solid var(--ink)" }}>{pct(row.scores.two)}</td>
                    <td style={{ padding: 10, borderBottom: "1px solid var(--ink)" }}>{pct(row.scores.three)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="row" style={{ gap: 12, flexWrap: "wrap", marginTop: 18 }}>
              <button type="button" className="btn btn--primary" onClick={() => setPhase("debrief")}>
                {copy.room.repair.debrief}
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const finalLost = resultB
    ? [resultB.zero, resultB.one].filter((score) => score < 0.5).length
    : 0;
  const finalForgotBoth = finalLost === 2;
  const finalForgotOne = finalLost === 1;
  return (
    <main className="field field--lavender play-page" dir={dir} lang={locale}>
      <div className="app-content" style={{ maxWidth: 820, textAlign: dir === "rtl" ? "right" : "left" }}>
        <p className="label">{copy.room.debrief.label}</p>
        <h1 style={{ fontSize: "clamp(38px, 9vw, 64px)" }}>{copy.room.debrief.title}</h1>
        <p style={{ maxWidth: 680 }}>
          {finalForgotBoth
            ? repairResult
              ? copy.room.debrief.bodyGone
              : copy.room.debrief.bodyGoneSkipped
            : finalForgotOne
              ? copy.room.debrief.bodyPartial
              : copy.room.debrief.bodyHeld}
        </p>
        <div className="card" style={{ marginTop: 18 }}>
          <p className="label" style={{ marginTop: 0 }}>{copy.room.debrief.yourRun}</p>
          <div className="stat-grid">
            <div className="stat-card">
              <p className="label">{copy.room.debrief.drawings}</p>
              <div className="stat-value" style={{ fontSize: 30 }}>{samples.length}</div>
              <div className="stat-delta">{copy.room.debrief.samples}</div>
            </div>
            <div className="stat-card">
              <p className="label">{copy.room.debrief.oldPair}</p>
              <div className="stat-value" style={{ fontSize: 30 }}>{resultB ? `${pct(resultB.zero)} / ${pct(resultB.one)}` : "—"}</div>
              <div className="stat-delta">{copy.room.debrief.afterB}</div>
            </div>
            <div className="stat-card">
              <p className="label">{copy.room.debrief.repair}</p>
              <div className="stat-value" style={{ fontSize: 30 }}>{repairResult ? `${pct(repairResult.after.zero)} / ${pct(repairResult.after.one)}` : copy.room.debrief.notRun}</div>
              <div className="stat-delta">{copy.room.debrief.afterReplay}</div>
            </div>
          </div>
          <div className="card" style={{ marginTop: 18, background: "var(--field-yellow)" }}>
            <p className="label" style={{ marginTop: 0 }}>{copy.room.debrief.takeaway}</p>
            <p style={{ margin: 0, fontWeight: 700 }}>{copy.room.debrief.takeawayText}</p>
          </div>
          <div className="row" style={{ gap: 12, flexWrap: "wrap", marginTop: 18 }}>
            <Link className="btn btn--primary" href="/app">
              {copy.room.debrief.back}
            </Link>
            <Link className="btn" href="/app/challenges/the-forgetting">
              {copy.room.debrief.setup}
            </Link>
            {!repairResult && resultB ? (
              <button type="button" className="btn" onClick={repair} disabled={training}>
                {training ? copy.room.debrief.replaying : copy.room.debrief.runRepair}
              </button>
            ) : null}
          </div>
          <div className="row" style={{ gap: 12, flexWrap: "wrap", marginTop: 14 }}>
            <Link className="btn" href={`/app/challenges/the-forgetting/learn/simple${readingQuery}`}>
              {copy.room.debrief.simpleReading}
            </Link>
            <Link className="btn" href={`/app/challenges/the-forgetting/learn/academic${readingQuery}`}>
              {copy.room.debrief.academicReading}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
