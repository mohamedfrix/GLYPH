import handler from "vinext/server/fetch-handler";

type WorkerEnv = Record<string, unknown>;
type WorkerContext = {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
};

const app = handler as unknown as {
  fetch(request: Request, env: WorkerEnv, ctx: WorkerContext): Promise<Response>;
};

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: WorkerContext) {
    // Expose Cloudflare text/secret bindings to server code. This is the
    // Worker equivalent of process.env, which is not populated automatically.
    (globalThis as { __GLYPH_ENV?: WorkerEnv }).__GLYPH_ENV = env;
    const response = await app.fetch(request, env, ctx);
    if (response.headers.has("cross-origin-opener-policy")) return response;

    // Google Identity Services uses a popup and postMessage. The default
    // same-origin COOP policy can block that handshake.
    const headers = new Headers(response.headers);
    headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
