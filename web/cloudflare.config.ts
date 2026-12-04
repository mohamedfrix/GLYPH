import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "web",
    entrypoint: "./worker/index.ts",
    compatibilityDate: "2026-12-04",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      VINEXT_KV_CACHE: bindings.kv(),
      SURREAL_URL: bindings.text(process.env.SURREAL_URL ?? ""),
      SURREAL_RPC: bindings.text(process.env.SURREAL_RPC ?? ""),
      SURREAL_NS: bindings.text(process.env.SURREAL_NS ?? "glyph"),
      SURREAL_DB: bindings.text(process.env.SURREAL_DB ?? "prod"),
      SURREAL_USER: bindings.text(process.env.SURREAL_USER ?? ""),
      SURREAL_PASS: bindings.text(process.env.SURREAL_PASS ?? ""),
      GOOGLE_CLIENT_ID: bindings.text(process.env.GOOGLE_CLIENT_ID ?? ""),
      NEXT_PUBLIC_GOOGLE_CLIENT_ID: bindings.text(
        process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "",
      ),
      AUTH_SECRET: bindings.text(process.env.AUTH_SECRET ?? ""),
      APP_URL: bindings.text(process.env.APP_URL ?? ""),
    },
  }),
});
