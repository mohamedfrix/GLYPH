/**
 * Server environment access.
 *
 * Next.js/local Node reads `process.env`; the Cloudflare Worker receives
 * bindings on its `env` argument. `worker/index.ts` copies those bindings to
 * `globalThis.__GLYPH_ENV`, so the same server code works in both runtimes.
 */
type EnvBag = Record<string, unknown>;

export function serverEnv(name: string): string | undefined {
  const bag = (globalThis as { __GLYPH_ENV?: EnvBag }).__GLYPH_ENV;
  const cloudflareValue = bag?.[name];
  if (typeof cloudflareValue === "string" && cloudflareValue.length > 0) return cloudflareValue;
  return process.env[name];
}
