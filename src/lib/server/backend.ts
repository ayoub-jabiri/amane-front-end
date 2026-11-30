import "server-only";
import { createHash, createHmac } from "node:crypto";
import type { z } from "zod";
import { parseRetryAfter } from "@/lib/api/errors";
import { BACKEND_TIMEOUT_MS } from "@/lib/constants";
import { backendTokenSchema } from "@/lib/schemas/backend";
import { backendEndpoints } from "@/lib/server/endpoints";

/*
 * Server-only client for the Himaya (Laravel) API. The browser never talks to the backend: it calls
 * the same-origin handlers in src/app/api/backend, which use this module. The backend URL is read
 * at runtime from the server-only BACKEND_URL and never reaches the browser (not even in errors).
 *
 * Most Himaya endpoints need a Sanctum token, but the web app is anonymous. So the server logs in
 * as a small pool of technical accounts (created on first use, credentials derived from
 * BACKEND_ACCOUNT_SECRET) and spreads visitors across them by a hash of their IP, which keeps the
 * backend's per-user limits (e.g. 5 reports/hour) from being shared by every visitor.
 * The visitor's identity is never sent to the backend.
 */

/** Login and register share the backend's 10/min per-IP limit, so keep the pool well under it. */
const DEFAULT_POOL_SIZE = 5;
/** Per backend call, including reading the body. Below the browser's own timeout (see constants). */
export { BACKEND_TIMEOUT_MS };
const HEALTH_TIMEOUT_MS = 5_000;
/** Pause before the single retry of an idempotent GET (a host waking up from scale-to-zero). */
const RETRY_DELAY_MS = 1_000;
const RETRYABLE_STATUSES = new Set([502, 503, 504]);
/** Default and cap for the pause after the backend rate-limits our logins (its window is 1 min). */
const AUTH_RETRY_AFTER_S = 60;
const API_PATH = "/api/v1";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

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

function poolSize() {
  const size = Number(process.env.BACKEND_ACCOUNT_POOL);
  return Number.isInteger(size) && size > 0 ? size : DEFAULT_POOL_SIZE;
}

function forwardedIp(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || undefined;
}

/** Maps a request to a stable pool slot without keeping the IP anywhere. */
export function pickSlot(headers: Headers): number {
  const ip = forwardedIp(headers) ?? "local";
  return createHash("sha256").update(ip).digest().readUInt32BE(0) % poolSize();
}

/** The visitor's IP, only for endpoints that the backend rate-limits per IP. */
export const clientIp = forwardedIp;

export interface Credentials {
  name: string;
  phone: string;
  password: string;
  real_pin: string;
  duress_pin: string;
}

export function credentialsFor(slot: number, secret = process.env.BACKEND_ACCOUNT_SECRET): Credentials {
  if (!secret) throw new BackendConfigError("BACKEND_ACCOUNT_SECRET is not set");
  const phone = `+2127${String(slot).padStart(8, "0")}`;
  const digest = createHmac("sha256", secret).update(phone).digest();
  const pin = (offset: number) => String(digest.readUInt16BE(offset) % 10_000).padStart(4, "0");
  const realPin = pin(0);
  let duressPin = pin(2);
  if (duressPin === realPin) duressPin = String((Number(realPin) + 1) % 10_000).padStart(4, "0");
  return {
    name: `Amane web ${slot}`,
    phone,
    password: digest.subarray(4, 20).toString("hex"),
    real_pin: realPin,
    duress_pin: duressPin,
  };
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
  body?: string;
  token?: string;
  ip?: string;
}

/** Idempotent GETs are retried once on network errors and 502/503/504 (cold starts). POSTs never are. */
async function send(path: string, { method, body, token, ip }: SendInit): Promise<Reply> {
  const url = backendUrl() + path;
  const init: RequestInit = {
    method,
    body,
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(ip ? { "X-Forwarded-For": ip } : {}),
    },
  };
  const attempts = method === "GET" ? 2 : 1;
  for (let attempt = 1; ; attempt++) {
    let reply: Reply;
    try {
      reply = await exchange(url, init, BACKEND_TIMEOUT_MS);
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

// Shared by every slot: after a 429 on login/register, nobody retries before the backend allows it.
const auth = ((globalThis as { __amaneAuth?: AuthState }).__amaneAuth ??= { blockedUntil: 0, registered: new Set() });

interface AuthState {
  /** Epoch ms before which login/register must not be attempted again. */
  blockedUntil: number;
  /** Slots for which this process already got a definitive answer from /register. */
  registered: Set<number>;
}

function authBusy(retryAfterS: number) {
  return new BackendError("The service is busy, please try again shortly.", 503, String(retryAfterS));
}

/** A 429 from login/register becomes a friendly 503 with a capped Retry-After, and pauses all logins. */
function throttled(reply: Reply): BackendError {
  const seconds = Math.min(parseRetryAfter(reply.retryAfter ?? null) || AUTH_RETRY_AFTER_S, AUTH_RETRY_AFTER_S);
  auth.blockedUntil = Date.now() + seconds * 1000;
  return authBusy(seconds);
}

function tokenOf(reply: Reply) {
  const parsed = backendTokenSchema.safeParse(reply.body);
  if (!parsed.success) throw new BackendError("The backend returned no token", 502);
  return parsed.data.data.token;
}

/** Account problems are ours, not the visitor's: never pass a 422 from login/register to the browser. */
function authFailure(reply: Reply, message: string) {
  const status = reply.status === 503 || reply.status === 504 ? reply.status : 502;
  return new BackendError(`${message} (backend status ${reply.status})`, status, status === 502 ? undefined : reply.retryAfter);
}

/**
 * Login only, for accounts that exist. Unknown accounts (login 422) are registered once per slot
 * per process, and /register already returns a token. Visitor IPs are never sent here.
 */
async function authenticate(slot: number): Promise<string> {
  const wait = Math.ceil((auth.blockedUntil - Date.now()) / 1000);
  if (wait > 0) throw authBusy(wait);
  const credentials = credentialsFor(slot);
  const login = () =>
    send(backendEndpoints.login, {
      method: "POST",
      body: JSON.stringify({ phone: credentials.phone, password: credentials.password }),
    });

  const first = await login();
  if (first.ok) return tokenOf(first);
  if (first.status === 429) throw throttled(first);
  if (first.status !== 422) throw authFailure(first, "Could not log in to the backend");
  if (auth.registered.has(slot)) {
    // Registered earlier and still rejected: most likely BACKEND_ACCOUNT_SECRET changed.
    throw authFailure(first, "The service account was rejected by the backend");
  }

  const register = await send(backendEndpoints.register, { method: "POST", body: JSON.stringify(credentials) });
  if (register.status === 429) throw throttled(register);
  if (register.ok) {
    auth.registered.add(slot);
    return tokenOf(register);
  }
  if (register.status === 422) {
    auth.registered.add(slot);
    // Another server instance may have just created it with the same credentials.
    const retry = await login();
    if (retry.ok) return tokenOf(retry);
    if (retry.status === 429) throw throttled(retry);
  }
  throw authFailure(register, "Could not create the service account");
}

// Survives dev hot reloads so each slot logs in once per server process.
const tokens: Map<number, Promise<string>> = ((globalThis as { __amaneTokens?: Map<number, Promise<string>> }).__amaneTokens ??=
  new Map());

function tokenFor(slot: number) {
  let token = tokens.get(slot);
  if (!token) {
    const pending = authenticate(slot);
    tokens.set(slot, pending);
    // Failures (including 429) are never cached: the next request tries again.
    pending.catch(() => {
      if (tokens.get(slot) === pending) tokens.delete(slot);
    });
    token = pending;
  }
  return token;
}

export interface BackendRequestInit<S extends z.ZodType = z.ZodType> {
  method?: "GET" | "POST";
  body?: unknown;
  query?: URLSearchParams;
  /** Validates the response body; a mismatch is a 502 (the details only go to the server logs). */
  schema?: S;
}

function validated(path: string, body: unknown, schema: z.ZodType | undefined) {
  if (!schema) return body;
  const parsed = schema.safeParse(body);
  if (parsed.success) return parsed.data;
  throw new BackendError(`Unexpected response from ${path}`, 502, undefined, { cause: parsed.error });
}

/** Authenticated call to the backend; logs in again once if the cached token was revoked. */
export async function backendRequest<S extends z.ZodType>(
  path: string,
  slot: number,
  init: BackendRequestInit<S> & { schema: S },
): Promise<z.infer<S>>;
export async function backendRequest(path: string, slot: number, init?: BackendRequestInit): Promise<unknown>;
export async function backendRequest(path: string, slot: number, init: BackendRequestInit = {}): Promise<unknown> {
  const url = init.query && [...init.query].length ? path + "?" + init.query : path;
  for (let attempt = 0; ; attempt++) {
    const pending = tokenFor(slot);
    const reply = await send(url, {
      method: init.method ?? "GET",
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      token: await pending,
    });
    if (reply.status === 401 && attempt === 0) {
      // Drop the revoked token, unless a concurrent request already replaced it.
      if (tokens.get(slot) === pending) tokens.delete(slot);
      continue;
    }
    if (!reply.ok) throw failure(reply, "Backend request to " + path + " failed");
    return validated(path, reply.body, init.schema);
  }
}

/** Anonymous POST (no token). `ip` is forwarded only so the backend can rate-limit per visitor. */
export async function backendPublicPost<S extends z.ZodType>(
  path: string,
  body: unknown,
  ip: string | undefined,
  schema: S,
): Promise<z.infer<S>>;
export async function backendPublicPost(path: string, body: unknown, ip?: string): Promise<unknown>;
export async function backendPublicPost(path: string, body: unknown, ip?: string, schema?: z.ZodType): Promise<unknown> {
  const reply = await send(path, { method: "POST", body: JSON.stringify(body), ip });
  if (!reply.ok) throw failure(reply, "Backend request to " + path + " failed");
  return validated(path, reply.body, schema);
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
