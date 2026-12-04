import "server-only";
import { isIP } from "node:net";
import type { z } from "zod";
import { BACKEND_TIMEOUT_MS } from "@/lib/constants";
import { backendEndpoints } from "@/lib/server/endpoints";

/*
 * Server-only client for the Himaya (Laravel) API. The browser never talks to the backend: it calls
 * the same-origin handlers in src/app/api/backend, which use this module. The backend URL is read
 * at runtime from the server-only BACKEND_URL and never reaches the browser (not even in errors).
 *
 * Every call is anonymous (no account, token or cookie). The backend rate-limits per visitor IP, so
 * the visitor's IP is forwarded in `X-Forwarded-For`, together with the optional shared
 * BACKEND_PROXY_KEY (`X-Amane-Proxy-Key`) that tells the backend the header comes from this proxy.
 */

/** Per backend call, including reading the body. Below the browser's own timeout (see constants). */
export { BACKEND_TIMEOUT_MS };
const HEALTH_TIMEOUT_MS = 5_000;
/** Pause before the single retry of an idempotent GET (a host waking up from scale-to-zero). */
const RETRY_DELAY_MS = 1_000;
const RETRYABLE_STATUSES = new Set([502, 503, 504]);
const API_PATH = "/api/v1";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
export const PROXY_KEY_HEADER = "X-Amane-Proxy-Key";

export class BackendError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfter?: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "BackendError";
  }
}

export class BackendConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackendConfigError";
  }
}

/**
 * `https://host`, `https://host/api/v1/` and `https://host//api/v1/` all become `https://host/api/v1`.
 * Only https is accepted, except http on localhost outside production.
 */
export function normalizeBackendUrl(raw: string, nodeEnv: string | undefined = process.env.NODE_ENV): string {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new BackendConfigError("BACKEND_URL is not a valid URL");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new BackendConfigError("BACKEND_URL must be an http(s) URL");
  }
  if (url.protocol === "http:" && (nodeEnv === "production" || !LOCAL_HOSTS.has(url.hostname))) {
    throw new BackendConfigError("BACKEND_URL must use https (http is only allowed for localhost in development)");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new BackendConfigError("BACKEND_URL must not contain credentials, a query or a fragment");
  }
  let path = url.pathname.replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  if (!path.endsWith(API_PATH)) path += API_PATH;
  return `${url.origin}${path}`;
}

type Env = Partial<Record<string, string>>;

let warnedLegacyName = false;

/** The normalized API base. A server-only `API_URL` is accepted as a deprecated alias. */
export function backendUrl(env: Env = process.env): string {
  let raw = env.BACKEND_URL?.trim();
  if (!raw && env.API_URL?.trim()) {
    raw = env.API_URL.trim();
    if (!warnedLegacyName) {
      warnedLegacyName = true;
      console.warn("[backend] Reading the backend URL from API_URL; rename it to BACKEND_URL (the supported name).");
    }
  }
  if (!raw) throw new BackendConfigError("BACKEND_URL is not set");
  return normalizeBackendUrl(raw, env.NODE_ENV);
}

/** The backend root, where its `/up` health check lives (outside `/api/v1`). */
export function backendOrigin(env: Env = process.env): string {
  return backendUrl(env).slice(0, -API_PATH.length);
}

/**
 * The visitor's IP: the first `X-Forwarded-For` hop (the one the hosting platform sets), else
 * `X-Real-IP`. Only a single, well-formed IP is returned, never a client-supplied chain.
 */
export function clientIp(headers: Headers): string | undefined {
  const candidate = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim();
  return candidate && isIP(candidate) ? candidate : undefined;
}

/** A backend answer whose body was read within the timeout. */
interface Reply {
  ok: boolean;
  status: number;
  retryAfter?: string;
  body: unknown;
}

function parse(text: string): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function failure(reply: Reply, fallback: string) {
  const message = (reply.body as { message?: unknown } | undefined)?.message;
  return new BackendError(typeof message === "string" && message ? message : fallback, reply.status, reply.retryAfter);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * One fetch with a hard timeout covering headers and body. Timeouts become 504 and network
 * failures 503; neither message contains the URL (the cause is kept for the server logs only).
 */
async function exchange(url: string, init: RequestInit, timeoutMs: number): Promise<Reply> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, cache: "no-store", signal: controller.signal });
    const body = parse(await res.text());
    return { ok: res.ok, status: res.status, retryAfter: res.headers.get("Retry-After") ?? undefined, body };
  } catch (error) {
    if (controller.signal.aborted) throw new BackendError("The backend did not answer in time", 504, undefined, { cause: error });
    throw new BackendError("The backend could not be reached", 503, undefined, { cause: error });
  } finally {
    clearTimeout(timer);
  }
}

interface SendInit {
  method: "GET" | "POST";
  /** JSON text, or multipart `FormData` (fetch sets its own `Content-Type` with the boundary). */
  body?: string | FormData;
  ip?: string;
  timeoutMs?: number;
}

/** Idempotent GETs are retried once on network errors and 502/503/504 (cold starts). POSTs never are. */
async function send(path: string, { method, body, ip, timeoutMs = BACKEND_TIMEOUT_MS }: SendInit): Promise<Reply> {
  const url = backendUrl() + path;
  const proxyKey = process.env.BACKEND_PROXY_KEY?.trim();
  const init: RequestInit = {
    method,
    body,
    headers: {
      Accept: "application/json",
      ...(typeof body === "string" ? { "Content-Type": "application/json" } : {}),
      ...(ip ? { "X-Forwarded-For": ip } : {}),
      ...(proxyKey ? { [PROXY_KEY_HEADER]: proxyKey } : {}),
    },
  };
  const attempts = method === "GET" ? 2 : 1;
  for (let attempt = 1; ; attempt++) {
    let reply: Reply;
    try {
      reply = await exchange(url, init, timeoutMs);
    } catch (error) {
      if (attempt < attempts) {
        await sleep(RETRY_DELAY_MS);
        continue;
      }
      throw error;
    }
    if (attempt < attempts && RETRYABLE_STATUSES.has(reply.status)) {
      await sleep(RETRY_DELAY_MS);
      continue;
    }
    return reply;
  }
}

export interface BackendRequestInit<S extends z.ZodType = z.ZodType> {
  method?: "GET" | "POST";
  /** Sent as JSON, or as multipart when it is `FormData`. */
  body?: unknown;
  query?: URLSearchParams;
  /** The visitor's IP (see `clientIp`), for the backend's per-IP rate limits. */
  ip?: string;
  /** Validates the response body; a mismatch is a 502 (the details only go to the server logs). */
  schema?: S;
  /** Longer than the default for uploads (the whole body is sent and answered within it). */
  timeoutMs?: number;
}

function validated(path: string, body: unknown, schema: z.ZodType | undefined) {
  if (!schema) return body;
  const parsed = schema.safeParse(body);
  if (parsed.success) return parsed.data;
  throw new BackendError(`Unexpected response from ${path}`, 502, undefined, { cause: parsed.error });
}

/**
 * Anonymous call to the backend. A non-2xx answer throws a `BackendError` that keeps the status
 * and `Retry-After`, so `fail` can pass 422/429/503 on to the browser.
 */
export async function backendRequest<S extends z.ZodType>(
  path: string,
  init: BackendRequestInit<S> & { schema: S },
): Promise<z.infer<S>>;
export async function backendRequest(path: string, init?: BackendRequestInit): Promise<unknown>;
export async function backendRequest(path: string, init: BackendRequestInit = {}): Promise<unknown> {
  const url = init.query && [...init.query].length ? path + "?" + init.query : path;
  const body = init.body;
  const reply = await send(url, {
    method: init.method ?? "GET",
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    ip: init.ip,
    timeoutMs: init.timeoutMs,
  });
  if (!reply.ok) throw failure(reply, "Backend request to " + path + " failed");
  return validated(path, reply.body, init.schema);
}

/** Anonymous POST; shorthand for `backendRequest(path, { method: "POST", body, ip, schema })`. */
export async function backendPublicPost<S extends z.ZodType>(
  path: string,
  body: unknown,
  ip: string | undefined,
  schema: S,
): Promise<z.infer<S>>;
export async function backendPublicPost(path: string, body: unknown, ip?: string): Promise<unknown>;
export async function backendPublicPost(path: string, body: unknown, ip?: string, schema?: z.ZodType): Promise<unknown> {
  return backendRequest(path, { method: "POST", body, ip, schema });
}

/** Whether the backend's root `/up` check answers 200. Never throws, never retries. */
export async function backendHealthy(): Promise<boolean> {
  try {
    const reply = await exchange(backendOrigin() + backendEndpoints.health, { method: "GET" }, HEALTH_TIMEOUT_MS);
    return reply.ok;
  } catch {
    return false;
  }
}
