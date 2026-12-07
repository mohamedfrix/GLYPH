import type { ModelArchitecture } from "@/lib/model-format";

export type LayerSpec =
  | { type: "conv"; filters: number; kernel: number; activation: string; padding: string; pool?: string }
  | { type: "dense"; units: number; activation: string }
  | { type: "flatten" }
  | { type: "dropout"; rate: number };

export type ModelSpec = {
  name: string;
  layers: LayerSpec[];
  input: string;
  output: string;
  optimizer: string;
  learningRate: number;
  batch: number;
  dropout: number;
  epochs: number;
  params?: number;
};

const presets: Record<"seedling" | "lab" | "wide", ModelSpec> = {
  seedling: {
    name: "Seedling",
    input: "28 × 28 × 1",
    output: "10 classes",
    optimizer: "Adam",
    learningRate: 0.001,
    batch: 32,
    dropout: 0,
    epochs: 20,
    params: 37_986,
    layers: [
      { type: "conv", filters: 8, kernel: 3, activation: "relu", padding: "same", pool: "max 2×2" },
      { type: "flatten" },
      { type: "dense", units: 24, activation: "relu" },
      { type: "dense", units: 10, activation: "softmax" },
    ],
  },
  lab: {
    name: "LeNet",
    input: "28 × 28 × 1",
    output: "10 classes",
    optimizer: "Adam",
    learningRate: 0.001,
    batch: 32,
    dropout: 0,
    epochs: 20,
    params: 44_426,
    layers: [
      { type: "conv", filters: 6, kernel: 5, activation: "tanh", padding: "valid", pool: "avg 2×2" },
      { type: "conv", filters: 16, kernel: 5, activation: "tanh", padding: "valid", pool: "avg 2×2" },
      { type: "flatten" },
      { type: "dense", units: 120, activation: "tanh" },
      { type: "dense", units: 84, activation: "tanh" },
      { type: "dense", units: 10, activation: "softmax" },
    ],
  },
  wide: {
    name: "Wide",
    input: "28 × 28 × 1",
    output: "10 classes",
    optimizer: "Adam",
    learningRate: 0.001,
    batch: 32,
    dropout: 0.3,
    epochs: 4,
    params: 421_642,
    layers: [
      { type: "conv", filters: 32, kernel: 3, activation: "relu", padding: "same", pool: "max 2×2" },
      { type: "conv", filters: 64, kernel: 3, activation: "relu", padding: "same", pool: "max 2×2" },
      { type: "flatten" },
      { type: "dense", units: 128, activation: "relu" },
      { type: "dropout", rate: 0.3 },
      { type: "dense", units: 10, activation: "softmax" },
    ],
  },
};

export function presetSpec(preset: "seedling" | "lab" | "wide", legacySeedling = false): ModelSpec {
  if (preset !== "seedling" || !legacySeedling) return presets[preset];
  return {
    ...presets.seedling,
    params: 50_618,
    layers: presets.seedling.layers.map((layer) =>
      layer.type === "dense" && layer.units === 24 ? { ...layer, units: 32 } : layer,
    ),
  };
}

export function advancedSpec(input: {
  layers: ({ type: "conv"; filters: number; kernel: number } | { type: "dense"; units: number })[];
  dropout: number;
  lr: number;
  batch: number;
  optimizer: "adam" | "sgd" | "rmsprop";
  epochs: number;
  params?: number;
}): ModelSpec {
  const layers: LayerSpec[] = [];
  let needsFlatten = true;
  for (const layer of input.layers) {
    if (layer.type === "conv") {
      layers.push({ type: "conv", filters: layer.filters, kernel: layer.kernel, activation: "relu", padding: "same", pool: "max 2×2" });
      needsFlatten = true;
    } else {
      if (needsFlatten) {
        layers.push({ type: "flatten" });
        needsFlatten = false;
      }
      layers.push({ type: "dense", units: layer.units, activation: "relu" });
    }
  }
  if (needsFlatten) layers.push({ type: "flatten" });
  if (input.dropout > 0) layers.push({ type: "dropout", rate: input.dropout });
  layers.push({ type: "dense", units: 10, activation: "softmax" });
  return {
    name: "Custom model",
    input: "28 × 28 × 1",
    output: "10 classes",
    optimizer: input.optimizer,
    learningRate: input.lr,
    batch: input.batch,
    dropout: input.dropout,
    epochs: input.epochs,
    params: input.params,
    layers,
  };
}

export function specFromArchitecture(architecture: ModelArchitecture, epochs = 20): ModelSpec {
  if (architecture.kind === "basic") {
    return presetSpec(architecture.preset, architecture.preset === "seedling" && architecture.version !== 2);
  }
  const layers: LayerSpec[] = [];
  let needsFlatten = true;
  for (const layer of architecture.layers) {
    if (layer.type === "conv") {
      layers.push({ type: "conv", filters: layer.filters, kernel: layer.kernel, activation: "relu", padding: "same", pool: "max 2×2" });
      needsFlatten = true;
    } else {
      if (needsFlatten) {
        layers.push({ type: "flatten" });
        needsFlatten = false;
      }
      layers.push({ type: "dense", units: layer.units, activation: "relu" });
    }
  }
  if (needsFlatten) layers.push({ type: "flatten" });
  if (architecture.dropout > 0) layers.push({ type: "dropout", rate: architecture.dropout });
  layers.push({ type: "dense", units: 10, activation: "softmax" });
  return {
    name: "Custom model",
    input: "28 × 28 × 1",
    output: "10 classes",
    optimizer: architecture.optimizer,
    learningRate: architecture.lr,
    batch: architecture.batch,
    dropout: architecture.dropout,
    epochs,
    layers,
  };
}
