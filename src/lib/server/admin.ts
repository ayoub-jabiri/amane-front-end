import "server-only";
import { BACKEND_TIMEOUT_MS } from "@/lib/constants";
import { ADMIN_COOKIE, ADMIN_SESSION_MAX_AGE_S } from "@/lib/admin/session";
import { backendUrl, BackendError, PROXY_KEY_HEADER } from "@/lib/server/backend";

/*
 * Server side of the admin dashboard. The browser never sees the admin Sanctum token: it lives in an
 * HttpOnly cookie, and the same-origin handlers in src/app/api/admin attach it as a Bearer token when they
 * call the Himaya backend (together with the shared X-Amane-Proxy-Key and the visitor's IP).
 */

/** Statuses that are meaningful to the dashboard and are passed on unchanged. Everything else becomes a generic 502/503/504. */
const PASS_THROUGH = new Set([200, 201, 401, 403, 404, 405, 409, 422, 429]);

/** Backend admin areas reachable through the catch-all proxy; `login` and `logout` have their own handlers. */
const ALLOWED_ROOTS = new Set(["me", "stats", "incidents", "flags", "cells", "centers", "community"]);
const SEGMENT = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_BODY_BYTES = 64 * 1024;
const MAX_QUERY_LENGTH = 1024;
const METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);

export type AdminMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface AdminReply {
  status: number;
  /** Parsed JSON body (`undefined` when the backend sent none). */
  body: unknown;
  retryAfter?: string;
}

export function isAdminMethod(method: string): method is AdminMethod {
  return METHODS.has(method);
}

/** `["incidents", "12", "status"]` -> `/incidents/12/status`, or `null` when the path may not be proxied. */
export function adminBackendPath(segments: readonly string[]): string | null {
  if (segments.length === 0 || segments.length > 4) return null;
  if (!segments.every((segment) => SEGMENT.test(segment))) return null;
  if (!ALLOWED_ROOTS.has(segments[0])) return null;
  return "/admin/" + segments.join("/");
}

export function validQueryString(search: string): boolean {
  return search.length <= MAX_QUERY_LENGTH;
}

export function readCookie(headers: Headers, name: string): string | undefined {
  for (const part of (headers.get("cookie") ?? "").split(";")) {
    const index = part.indexOf("=");
    if (index > 0 && part.slice(0, index).trim() === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim());
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

export function readAdminToken(headers: Headers): string | undefined {
  return readCookie(headers, ADMIN_COOKIE) || undefined;
}

/** HttpOnly + SameSite=Lax always; Secure everywhere except `next dev` (browsers refuse Secure cookies over plain http on some platforms). */
function cookieAttributes(maxAge: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`;
}

export function sessionCookie(token: string, maxAgeSeconds: number): string {
  return `${ADMIN_COOKIE}=${encodeURIComponent(token)}${cookieAttributes(Math.max(60, Math.floor(maxAgeSeconds)))}`;
}

export function clearedSessionCookie(): string {
  return `${ADMIN_COOKIE}=${cookieAttributes(0)}`;
}

/** Cookie lifetime: until the backend token expires, never more than ADMIN_SESSION_MAX_AGE_S. */
export function sessionMaxAge(expiresAt: unknown, now = Date.now()): number {
  const expires = typeof expiresAt === "string" ? Date.parse(expiresAt) : NaN;
  if (Number.isNaN(expires)) return ADMIN_SESSION_MAX_AGE_S;
  return Math.min(ADMIN_SESSION_MAX_AGE_S, Math.floor((expires - now) / 1000));
}

/**
 * CSRF guard for state-changing calls (SameSite=Lax already blocks cross-site POSTs; this also rejects
 * same-site siblings). The browser always sends `Origin` on fetch POST/PUT/PATCH/DELETE.
 */
export function isSameOrigin(request: Request): boolean {
  if (request.method === "GET" || request.method === "HEAD") return true;
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host");
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return request.headers.get("sec-fetch-site") === "same-origin";
}

/** Reads a JSON request body (max 64 KB). Returns `undefined` for no body and `null` when it is not valid JSON. */
export async function readJsonBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (!text) return undefined;
  if (text.length > MAX_BODY_BYTES) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

interface AdminRequestInit {
  method: AdminMethod;
  token?: string;
  query?: string;
  body?: unknown;
  ip?: string;
}

/**
 * One authenticated call to the Himaya admin API. Timeouts become a 504 and network failures a 503
 * (`BackendError`); HTTP error statuses are returned, not thrown, so the caller can pass them on.
 */
export async function adminRequest(path: string, { method, token, query, body, ip }: AdminRequestInit): Promise<AdminReply> {
  const proxyKey = process.env.BACKEND_PROXY_KEY?.trim();
  const url = backendUrl() + path + (query ? (query.startsWith("?") ? query : "?" + query) : "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), BACKEND_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method,
      cache: "no-store",
      signal: controller.signal,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(ip ? { "X-Forwarded-For": ip } : {}),
        ...(proxyKey ? { [PROXY_KEY_HEADER]: proxyKey } : {}),
      },
    });
    const text = await res.text();
    let parsed: unknown;
    try {
      parsed = text ? JSON.parse(text) : undefined;
    } catch {
      parsed = undefined;
    }
    return { status: res.status, body: parsed, retryAfter: res.headers.get("Retry-After") ?? undefined };
  } catch (error) {
    if (controller.signal.aborted) throw new BackendError("The backend did not answer in time", 504, undefined, { cause: error });
    throw new BackendError("The backend could not be reached", 503, undefined, { cause: error });
  } finally {
    clearTimeout(timer);
  }
}

/** Only the documented envelope fields cross to the browser. */
function sanitize(body: unknown): Record<string, unknown> {
  const source = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of ["success", "message", "data", "meta", "errors"]) {
    if (key in source) out[key] = source[key];
  }
  return out;
}

/**
 * The browser-facing answer for a backend reply. Statuses the dashboard understands are passed on with
 * the envelope; 5xx and anything unexpected become a generic 502 (details stay in the server logs).
 * A 401 also clears the session cookie, so an expired or revoked token sends the visitor back to the login page.
 */
export function adminResponse(reply: AdminReply): Response {
  const headers = new Headers({ "Cache-Control": "no-store" });

  if (!PASS_THROUGH.has(reply.status)) {
    console.error("[admin proxy] unexpected backend status", reply.status);
    return Response.json({ success: false, message: "The service is temporarily unavailable." }, { status: 502, headers });
  }
  if (reply.status === 401) headers.append("Set-Cookie", clearedSessionCookie());
  if (reply.retryAfter) headers.set("Retry-After", reply.retryAfter);
  const envelope = sanitize(reply.body);
  if (!("success" in envelope)) envelope.success = reply.status < 400;
  return Response.json(envelope, { status: reply.status, headers });
}

export function adminFailure(error: unknown): Response {
  const headers = { "Cache-Control": "no-store" };
  if (error instanceof BackendError && (error.status === 503 || error.status === 504)) {
    console.warn("[admin proxy]", error.message, error.cause ?? "");
    return Response.json({ success: false, message: error.message }, { status: error.status, headers });
  }
  console.error("[admin proxy]", error);
  return Response.json({ success: false, message: "The service is temporarily unavailable." }, { status: 503, headers });
}

export function forbidden(): Response {
  return Response.json({ success: false, message: "Cross-origin request refused." }, { status: 403, headers: { "Cache-Control": "no-store" } });
}
