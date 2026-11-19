import { createHash, createHmac } from "node:crypto";

/*
 * Server-only client for the Himaya (Laravel) API. The browser never talks to the backend: it calls
 * the same-origin handlers in src/app/api/backend, which use this module.
 *
 * Most Himaya endpoints need a Sanctum token, but the web app is anonymous. So the server logs in
 * as a small pool of technical accounts (created on first use, credentials derived from
 * BACKEND_ACCOUNT_SECRET) and spreads visitors across them by a hash of their IP, which keeps the
 * backend's per-user limits (e.g. 5 reports/hour) from being shared by every visitor.
 * The visitor's identity is never sent to the backend.
 */

const DEFAULT_POOL_SIZE = 10;

export class BackendError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfter?: string,
  ) {
    super(message);
    this.name = "BackendError";
  }
}

export class BackendConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackendConfigError";
  }
}

function backendUrl() {
  const url = process.env.BACKEND_URL?.trim().replace(/\/+$/, "");
  if (!url) throw new BackendConfigError("BACKEND_URL is not set");
  return url;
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

interface Envelope<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

async function parse(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function failure(res: Response, body: unknown, fallback: string) {
  const message = (body as { message?: unknown } | undefined)?.message;
  return new BackendError(
    typeof message === "string" && message ? message : fallback,
    res.status,
    res.headers.get("Retry-After") ?? undefined,
  );
}

async function send(path: string, init: RequestInit & { token?: string; ip?: string }) {
  const { token, ip, headers, ...rest } = init;
  return fetch(`${backendUrl()}${path}`, {
    ...rest,
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(rest.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(ip ? { "X-Forwarded-For": ip } : {}),
      ...headers,
    },
  });
}

async function authenticate(slot: number): Promise<string> {
  const credentials = credentialsFor(slot);
  const login = await send("/login", {
    method: "POST",
    body: JSON.stringify({ phone: credentials.phone, password: credentials.password }),
  });
  const loginBody = await parse(login);
  if (login.ok) return (loginBody as Envelope<{ token: string }>).data!.token;
  if (login.status !== 422) throw failure(login, loginBody, "Could not log in to the backend");

  // Unknown account on this backend yet: create it.
  const register = await send("/register", { method: "POST", body: JSON.stringify(credentials) });
  const registerBody = await parse(register);
  if (!register.ok) throw failure(register, registerBody, "Could not create the service account");
  return (registerBody as Envelope<{ token: string }>).data!.token;
}

// Survives dev hot reloads so each slot logs in once per server process.
const tokens: Map<number, Promise<string>> = ((globalThis as { __amaneTokens?: Map<number, Promise<string>> }).__amaneTokens ??=
  new Map());

function tokenFor(slot: number) {
  let token = tokens.get(slot);
  if (!token) {
    token = authenticate(slot);
    tokens.set(slot, token);
    token.catch(() => tokens.delete(slot));
  }
  return token;
}

export interface BackendRequestInit {
  method?: "GET" | "POST";
  body?: unknown;
  query?: URLSearchParams;
}

/** Authenticated call to the backend; logs in again once if the cached token was revoked. */
export async function backendRequest<T>(path: string, slot: number, init: BackendRequestInit = {}): Promise<T> {
  const url = init.query && [...init.query].length ? `${path}?${init.query}` : path;
  for (let attempt = 0; ; attempt++) {
    const token = await tokenFor(slot);
    const res = await send(url, {
      method: init.method ?? "GET",
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      token,
    });
    if (res.status === 401 && attempt === 0) {
      tokens.delete(slot);
      continue;
    }
    const body = await parse(res);
    if (!res.ok) throw failure(res, body, `Backend request to ${path} failed`);
    return body as T;
  }
}

/** Anonymous POST (no token). `ip` is forwarded only so the backend can rate-limit per visitor. */
export async function backendPublicPost<T>(path: string, body: unknown, ip?: string): Promise<T> {
  const res = await send(path, { method: "POST", body: JSON.stringify(body), ip });
  const parsed = await parse(res);
  if (!res.ok) throw failure(res, parsed, `Backend request to ${path} failed`);
  return parsed as T;
}

/** Unwraps the `{ success, message, data }` envelope of a Himaya response. */
export function unwrap<T>(response: Envelope<T>): T {
  return response.data as T;
}
