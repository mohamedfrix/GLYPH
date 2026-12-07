export type ModelArchitecture =
  | { kind: "basic"; preset: "seedling" | "lab" | "wide"; version?: number }
  | {
      kind: "advanced";
      layers: ({ type: "conv"; filters: number; kernel: number } | { type: "dense"; units: number })[];
      dropout: number;
      lr: number;
      batch: number;
      optimizer: "adam" | "sgd" | "rmsprop";
    };

export type SerializedWeight = {
  name: string;
  shape: number[];
  data: string;
};

export function float32ToBase64(values: Float32Array): string {
  const bytes = new Uint8Array(values.buffer, values.byteOffset, values.byteLength);
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

export function base64ToFloat32(value: string): Float32Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Float32Array(bytes.buffer);
}
