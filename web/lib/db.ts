import { serverEnv } from "./env";

type RpcError = { code: number; message: string };
type RpcResponse<T> = { id: number; result?: T; error?: RpcError };
type Statement = { status: string; result: unknown; detail?: string; time?: string };

let cached: { token: string; expiresAt: number } | null = null;
let tokenPromise: Promise<string> | null = null;

function env(name: string): string {
  const value = serverEnv(name);
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

const rpcUrl = () => env("SURREAL_RPC");
const ns = () => env("SURREAL_NS");
const db = () => env("SURREAL_DB");

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function signIn(): Promise<string> {
  const response = await fetch(rpcUrl(), {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      id: 1,
      method: "signin",
      params: [
        {
          user: env("SURREAL_USER"),
          pass: env("SURREAL_PASS"),
          ns: ns(),
          db: db(),
        },
      ],
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });

  const json = (await response.json()) as RpcResponse<string>;
  if (!response.ok || typeof json.result !== "string") {
    throw new Error(`SurrealDB sign-in failed (${response.status})`);
  }
  return json.result;
}

async function getToken(): Promise<string> {
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;

  if (!tokenPromise) {
    tokenPromise = signIn()
      .then((token) => {
        cached = { token, expiresAt: Date.now() + 55 * 60_000 };
        return token;
      })
      .finally(() => {
        tokenPromise = null;
      });
  }

  return tokenPromise;
}

async function queryOnce(
  sql: string,
  vars: Record<string, unknown>,
  token: string,
): Promise<Statement[]> {
  const response = await fetch(rpcUrl(), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      authorization: `Bearer ${token}`,
      "surreal-ns": ns(),
      "surreal-db": db(),
    },
    body: JSON.stringify({ id: 1, method: "query", params: [sql, vars] }),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });

  if (response.status === 401 || response.status === 403) {
    cached = null;
    throw new Error("SurrealDB token expired");
  }

  const json = (await response.json()) as RpcResponse<Statement[]>;
  if (!response.ok || json.error) {
    throw new Error(json.error?.message ?? `SurrealDB query failed (${response.status})`);
  }
  return json.result ?? [];
}

export async function dbQuery<T = unknown>(
  sql: string,
  vars: Record<string, unknown> = {},
): Promise<T[]> {
  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const token = await getToken();
      const statements = await queryOnce(sql, vars, token);
      const failed = statements.find((statement) => statement.status !== "OK");
      if (failed) {
        const detail =
          failed.detail ??
          (typeof failed.result === "string" ? failed.result : JSON.stringify(failed.result));
        throw new Error(detail || "SurrealDB statement failed");
      }
      return statements.map((statement) => statement.result as T);
    } catch (error) {
      lastError = error;
      cached = null;
      await sleep(250 * (attempt + 1));
    }
  }

  throw lastError instanceof Error ? lastError : new Error("SurrealDB query failed");
}

/** First record from the first statement. */
export async function dbOne<T>(sql: string, vars: Record<string, unknown> = {}): Promise<T | null> {
  const [first] = await dbQuery<unknown>(sql, vars);
  if (Array.isArray(first)) return (first[0] as T) ?? null;
  return (first as T) ?? null;
}

/** All records from the first statement. */
export async function dbAll<T>(sql: string, vars: Record<string, unknown> = {}): Promise<T[]> {
  const [first] = await dbQuery<unknown>(sql, vars);
  return Array.isArray(first) ? (first as T[]) : [];
}
