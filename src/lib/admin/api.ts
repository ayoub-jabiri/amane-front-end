import { ADMIN_LOGIN_PATH } from "@/lib/admin/session";
import type { PageMeta } from "@/lib/admin/types";

const BASE = "/api/admin";
const TIMEOUT_MS = 25_000;

export class AdminApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Laravel validation errors: field -> messages. */
    readonly errors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

export interface AdminResult<T, M = PageMeta> {
  data: T;
  meta?: M;
  message: string;
}

interface Options {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, string | number | undefined | null>;
  body?: unknown;
  signal?: AbortSignal;
}

export function queryString(query: Options["query"]): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? "?" + text : "";
}

/**
 * Calls the same-origin admin proxy. The session lives in an HttpOnly cookie, so nothing is attached here.
 * A 401 (expired or revoked session) sends the browser back to the login page.
 */
export async function adminFetch<T, M = PageMeta>(path: string, { method = "GET", query, body, signal }: Options = {}): Promise<AdminResult<T, M>> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(BASE + path + queryString(query), {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json", ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new AdminApiError("network", 0);
  }

  let json: { success?: boolean; message?: string; data?: T; meta?: M; errors?: Record<string, string[]> } = {};
  try {
    json = await response.json();
  } catch {
    // Non-JSON answer (a platform error page): handled by the status below.
  }

  if (response.status === 401 && typeof window !== "undefined" && window.location.pathname !== ADMIN_LOGIN_PATH) {
    window.location.assign(ADMIN_LOGIN_PATH);
  }
  if (!response.ok || json.success === false) {
    throw new AdminApiError(json.message ?? "error", response.status, json.errors);
  }
  return { data: json.data as T, meta: json.meta, message: json.message ?? "OK" };
}
