import { API_URL } from "@/lib/constants";
import { localeConfig } from "@/lib/i18n";
import type { ApiResponse, Locale } from "@/types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Seconds from the `Retry-After` header (429/503), when the server sends one. */
    readonly retryAfter?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** `Retry-After` is either delay-seconds or an HTTP date. */
export function parseRetryAfter(value: string | null, now = Date.now()): number | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  const date = Date.parse(trimmed);
  if (Number.isNaN(date)) return undefined;
  return Math.max(0, Math.ceil((date - now) / 1000));
}

async function readErrorMessage(res: Response, fallback: string) {
  try {
    const body = (await res.json()) as { message?: unknown };
    return typeof body.message === "string" && body.message ? body.message : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Calls the backend and unwraps the `{ success, message, data }` envelope. The locale is sent as
 * `?locale=` (cache-friendly) and `Accept-Language`, so translated content comes back resolved.
 * No auth header or cookies are ever attached.
 */
export async function apiRequest<T>(path: string, locale: Locale, init?: RequestInit): Promise<T> {
  const url = `${API_URL}${path}${path.includes("?") ? "&" : "?"}locale=${locale}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      "Accept-Language": localeConfig[locale].htmlLang,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  if (!res.ok) {
    throw new ApiError(
      await readErrorMessage(res, `Request to ${path} failed`),
      res.status,
      parseRetryAfter(res.headers.get("Retry-After")),
    );
  }

  const body = (await res.json()) as ApiResponse<T>;
  if (!body.success) throw new ApiError(body.message, res.status);
  return body.data;
}

/** Like `apiRequest`, but resolves to `undefined` on 404 so pages can call `notFound()`. */
export async function apiRequestOptional<T>(path: string, locale: Locale): Promise<T | undefined> {
  try {
    return await apiRequest<T>(path, locale);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}
