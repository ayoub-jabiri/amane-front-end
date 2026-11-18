import { API_URL } from "@/lib/constants";
import { localeConfig } from "@/lib/i18n";
import type { ApiResponse, Locale } from "@/types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Calls the backend and unwraps the `{ success, message, data }` envelope. The locale is sent as
 * `?locale=` (cache-friendly) and `Accept-Language`, so translated content comes back resolved.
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
  if (!res.ok) throw new ApiError(`Request to ${path} failed`, res.status);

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
