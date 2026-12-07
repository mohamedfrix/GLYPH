import type * as tfType from "@tensorflow/tfjs";

export type BackendChoice = "auto" | "webgpu" | "webgl" | "wasm" | "cpu";

export function backendFromLocation(): BackendChoice {
  if (typeof window === "undefined") return "auto";
  const value = new URLSearchParams(window.location.search).get("backend");
  return value === "webgpu" || value === "webgl" || value === "wasm" || value === "cpu" ? value : "auto";
}

/**
 * Backend order is deliberate: WebGPU is fast where complete, WebGL is the
 * broadest GPU option, WASM accelerates CPU, and pure CPU is the final fallback.
 * A backend is only accepted after tf.ready() succeeds.
 */
export async function prepareBackend(
  tf: typeof tfType,
  requested: BackendChoice = "auto",
): Promise<BackendChoice> {
  const order: Exclude<BackendChoice, "auto">[] =
    requested === "auto" ? ["webgpu", "webgl", "cpu"] : [requested];

  for (const backend of order) {
    try {
      if (backend === "webgpu") await import("@tensorflow/tfjs-backend-webgpu");
      if (backend === "wasm") {
        const wasm = await import("@tensorflow/tfjs-backend-wasm");
        wasm.setWasmPaths("/tfjs-wasm/");
      }
      const ok = await tf.setBackend(backend);
      if (!ok) continue;
      await tf.ready();
      if (tf.getBackend() === backend) return backend;
    } catch {
      // Try the next backend.
    }
  }

  await tf.setBackend("cpu");
  await tf.ready();
  return "cpu";
}
