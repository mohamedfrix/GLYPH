"use client";

import { useState } from "react";

type Fixture = {
  classes: Record<string, { train: number[][]; test: number[][] }>;
};

type Sample = { label: number; pixels: number[] };

type SeedResult = {
  seed: number;
  oldBefore: number;
  oldAfter: number;
  newAfter: number;
  replayOld: number;
  jointOld: number;
  jointNew: number;
  pass: boolean;
};

const TRAIN_PER_CLASS = 15;
const TEST_PER_CLASS = 5;
const REPLAY_PER_CLASS = 8;
const EPOCHS = 30;
const REPLAY_EPOCHS = 15;

function samples(
  fixture: Fixture,
  digits: number[],
  split: "train" | "test",
  count: number,
): Sample[] {
  return digits.flatMap((digit) =>
    fixture.classes[String(digit)][split]
      .slice(0, count)
      .map((pixels) => ({ label: digit, pixels })),
  );
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image"));
    image.src = src;
  });
}

function pixelsFrom(image: CanvasImageSource, rotate = 0, scale = 1, dx = 0, dy = 0): number[] {
  const canvas = document.createElement("canvas");
  canvas.width = 28;
  canvas.height = 28;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return new Array(784).fill(0);
  context.fillStyle = "#000";
  context.fillRect(0, 0, 28, 28);
  context.save();
  context.translate(14 + dx, 14 + dy);
  context.rotate((rotate * Math.PI) / 180);
  context.scale(scale, scale);
  context.drawImage(image, -11, -11, 22, 22);
  context.restore();
  const data = context.getImageData(0, 0, 28, 28).data;
  const values = new Array<number>(784);
  for (let i = 0; i < values.length; i += 1) values[i] = data[i * 4] / 255;
  return values;
}

async function handFixture(): Promise<Fixture> {
  const classes: Fixture["classes"] = {};
  const variants = Array.from({ length: 25 }, (_, index) => {
    const rotate = ((index % 10) - 5) * 2.6;
    const scale = 0.86 + ((index * 7) % 11) * 0.025;
    const dx = ((index % 5) - 2) * 0.7;
    const dy = (((index * 3) % 5) - 2) * 0.7;
    return [rotate, scale, dx, dy];
  });
  for (let digit = 0; digit < 4; digit += 1) {
    const image = await loadImage(`/digits/hand-${digit}-canvas-ink.svg`);
    const rows = variants.map(([rotate, scale, dx, dy]) => pixelsFrom(image, rotate, scale, dx, dy));
    classes[String(digit)] = {
      train: rows.slice(0, 20),
      test: rows.slice(20, 25),
    };
  }
  return { classes };
}

function buildModel(tf: typeof import("@tensorflow/tfjs"), seed: number) {
  const model = tf.sequential();
  model.add(
    tf.layers.dense({
      inputShape: [784],
      units: 64,
      activation: "relu",
      kernelInitializer: tf.initializers.glorotUniform({ seed }),
      biasInitializer: "zeros",
    }),
  );
  model.add(
    tf.layers.dense({
      units: 32,
      activation: "relu",
      kernelInitializer: tf.initializers.glorotUniform({ seed: seed + 1 }),
      biasInitializer: "zeros",
    }),
  );
  model.add(
    tf.layers.dense({
      units: 4,
      activation: "softmax",
      kernelInitializer: tf.initializers.glorotUniform({ seed: seed + 2 }),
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

async function train(
  tf: typeof import("@tensorflow/tfjs"),
  model: import("@tensorflow/tfjs").LayersModel,
  rows: Sample[],
  epochs: number,
) {
  const xs = tf.tensor2d(rows.map((row) => row.pixels));
  const ys = tf.oneHot(tf.tensor1d(rows.map((row) => row.label), "int32"), 4);
  await model.fit(xs, ys, {
    epochs,
    batchSize: 16,
    shuffle: true,
    verbose: 0,
  });
  xs.dispose();
  ys.dispose();
}

async function accuracy(
  tf: typeof import("@tensorflow/tfjs"),
  model: import("@tensorflow/tfjs").LayersModel,
  rows: Sample[],
): Promise<number> {
  const xs = tf.tensor2d(rows.map((row) => row.pixels));
  const predicted = model.predict(xs) as import("@tensorflow/tfjs").Tensor;
  const labels = Array.from(predicted.argMax(1).dataSync());
  predicted.dispose();
  xs.dispose();
  const correct = rows.reduce((sum, row, index) => sum + (Number(labels[index]) === row.label ? 1 : 0), 0);
  return correct / rows.length;
}

async function scorePair(
  tf: typeof import("@tensorflow/tfjs"),
  model: import("@tensorflow/tfjs").LayersModel,
  rows: Sample[],
): Promise<number> {
  const digits = Array.from(new Set(rows.map((row) => row.label)));
  const scores: number[] = [];
  for (const digit of digits) {
    scores.push(await accuracy(tf, model, rows.filter((row) => row.label === digit)));
  }
  return mean(scores);
}

async function runSeed(
  tf: typeof import("@tensorflow/tfjs"),
  fixture: Fixture,
  seed: number,
): Promise<SeedResult> {
  const oldTrain = samples(fixture, [0, 1], "train", TRAIN_PER_CLASS);
  const newTrain = samples(fixture, [2, 3], "train", TRAIN_PER_CLASS);
  const oldTest = samples(fixture, [0, 1], "test", TEST_PER_CLASS);
  const newTest = samples(fixture, [2, 3], "test", TEST_PER_CLASS);

  const model = buildModel(tf, seed);
  await train(tf, model, oldTrain, EPOCHS);
  const oldBefore = await scorePair(tf, model, oldTest);

  await train(tf, model, newTrain, EPOCHS);
  const oldAfter = await scorePair(tf, model, oldTest);
  const newAfter = await scorePair(tf, model, newTest);

  const replay = [
    ...newTrain,
    ...samples(fixture, [0, 1], "train", REPLAY_PER_CLASS),
  ];
  await train(tf, model, replay, REPLAY_EPOCHS);
  const replayOld = await scorePair(tf, model, oldTest);
  model.dispose();

  const joint = buildModel(tf, seed + 100);
  await train(
    tf,
    joint,
    [...oldTrain, ...newTrain],
    EPOCHS,
  );
  const jointOld = await scorePair(tf, joint, oldTest);
  const jointNew = await scorePair(tf, joint, newTest);
  joint.dispose();

  return {
    seed,
    oldBefore,
    oldAfter,
    newAfter,
    replayOld,
    jointOld,
    jointNew,
    pass: oldBefore >= 0.75 && oldAfter <= 0.2 && newAfter >= 0.8,
  };
}

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export default function ForgettingPrototypePage() {
  const [source, setSource] = useState<"mnist" | "hand">("mnist");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Ready.");
  const [error, setError] = useState("");
  const [results, setResults] = useState<SeedResult[]>([]);

  async function run() {
    if (busy) return;
    setBusy(true);
    setError("");
    setResults([]);
    setStatus(source === "mnist" ? "Loading MNIST fixture…" : "Rendering hand-drawn starter variants…");
    try {
      const tf = await import("@tensorflow/tfjs");
      await tf.setBackend("cpu");
      await tf.ready();
      let fixture: Fixture;
      if (source === "mnist") {
        const response = await fetch("/challenge/harness/mnist-0123.json", { cache: "no-store" });
        if (!response.ok) throw new Error("fixture");
        fixture = (await response.json()) as Fixture;
      } else {
        fixture = await handFixture();
      }

      for (const seed of [1, 2, 3]) {
        setStatus(`Training seed ${seed} of 3…`);
        const result = await runSeed(tf, fixture, seed);
        setResults((current) => [...current, result]);
      }
      setStatus("Finished. This is a harness, not the final challenge.");
    } catch (cause) {
      console.error(cause);
      setError(`Harness failed: ${cause instanceof Error ? cause.message : String(cause)}`);
      setStatus("Failed.");
    } finally {
      setBusy(false);
    }
  }

  const passed = results.filter((result) => result.pass).length;

  return (
    <main className="field" dir="ltr" lang="en">
      <div className="app-content" style={{ textAlign: "left" }}>
        <div className="app-greeting">
          <p className="label">PROTOTYPE · THE FORGETTING</p>
          <h1 style={{ fontSize: "clamp(34px, 8vw, 52px)", overflowWrap: "anywhere" }}>Model harness</h1>
          <p>
            Disjoint 4-class test: train 0/1, then 2/3, then test both pairs. 15 train + 5 test per class.
            This is a temporary route, not the final challenge.
          </p>
        </div>

        <div className="card">
          <div className="row" style={{ justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
            <div>
              <h2 className="section-title" style={{ margin: 0 }}>0 / 1 → 2 / 3</h2>
              <p className="caption" style={{ margin: "6px 0 0" }}>
                4-output MLP · 30 epochs per lesson · 8 replay examples per old class · 3 seeds
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <label htmlFor="source" className="label" style={{ margin: 0 }}>Data</label>
              <select
                id="source"
                value={source}
                onChange={(event) => setSource(event.target.value as "mnist" | "hand")}
                disabled={busy}
                style={{ height: 44, border: "2px solid var(--ink)", background: "var(--paper)", padding: "0 10px", fontWeight: 700 }}
              >
                <option value="mnist">MNIST samples</option>
                <option value="hand">Hand-drawn starter variants</option>
              </select>
              <button type="button" className="btn btn--primary" onClick={run} disabled={busy}>
                {busy ? "Running…" : "Run 3 seeds"}
              </button>
            </div>
          </div>

          <div className="card" style={{ marginTop: 18, background: "var(--field-lavender)" }}>
            <p className="label" style={{ marginTop: 0 }}>Status</p>
            <p style={{ margin: 0 }} aria-live="polite">{status}</p>
            {error ? <p style={{ margin: "10px 0 0", color: "var(--error-text)" }}>{error}</p> : null}
          </div>

          {results.length > 0 ? (
            <>
              <p className="label" style={{ marginTop: 22 }}>
                {passed}/{results.length} seeds pass · old ≤ 20% · new ≥ 80%
              </p>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 650 }}>
                  <thead>
                    <tr style={{ textAlign: "left" }}>
                      <th style={{ padding: 10, borderBottom: "2px solid var(--ink)" }}>Seed</th>
                      <th style={{ padding: 10, borderBottom: "2px solid var(--ink)" }}>Old before</th>
                      <th style={{ padding: 10, borderBottom: "2px solid var(--ink)" }}>Old after</th>
                      <th style={{ padding: 10, borderBottom: "2px solid var(--ink)" }}>New after</th>
                      <th style={{ padding: 10, borderBottom: "2px solid var(--ink)" }}>Replay old</th>
                      <th style={{ padding: 10, borderBottom: "2px solid var(--ink)" }}>Joint old</th>
                      <th style={{ padding: 10, borderBottom: "2px solid var(--ink)" }}>Joint new</th>
                      <th style={{ padding: 10, borderBottom: "2px solid var(--ink)" }}>Pass</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((result) => (
                      <tr key={result.seed}>
                        <td style={{ padding: 10, borderBottom: "1px solid var(--ink)" }}>{result.seed}</td>
                        <td style={{ padding: 10, borderBottom: "1px solid var(--ink)" }}>{pct(result.oldBefore)}</td>
                        <td style={{ padding: 10, borderBottom: "1px solid var(--ink)" }}>{pct(result.oldAfter)}</td>
                        <td style={{ padding: 10, borderBottom: "1px solid var(--ink)" }}>{pct(result.newAfter)}</td>
                        <td style={{ padding: 10, borderBottom: "1px solid var(--ink)" }}>{pct(result.replayOld)}</td>
                        <td style={{ padding: 10, borderBottom: "1px solid var(--ink)" }}>{pct(result.jointOld)}</td>
                        <td style={{ padding: 10, borderBottom: "1px solid var(--ink)" }}>{pct(result.jointNew)}</td>
                        <td style={{ padding: 10, borderBottom: "1px solid var(--ink)", fontWeight: 800 }}>
                          {result.pass ? "PASS" : "CHECK"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="caption" style={{ marginTop: 12 }}>
                Source: {source === "mnist" ? "MNIST" : "hand-drawn starter variants"}. The pass rule is strict:
                old before ≥ 75%, old after ≤ 20%, new after ≥ 80%. A “CHECK” seed is not necessarily a failed
                effect; inspect the numbers.
              </p>
            </>
          ) : null}
        </div>
      </div>
    </main>
  );
}
