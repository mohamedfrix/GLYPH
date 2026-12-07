export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  // Lazy cleanup runs on model reads/writes; this hourly pass removes expired
  // rows even when nobody visits the board. Serverless deployments still rely
  // on the lazy pass.
  const { purgeExpiredModels } = await import("./lib/model-ttl");
  const timer = setInterval(() => {
    void purgeExpiredModels();
  }, 60 * 60 * 1000);
  if (typeof timer === "object" && "unref" in timer) timer.unref();
}
