import { BackendConfigError, BackendError } from "@/lib/server/backend";

/** `{ success, message, data }`: the envelope `apiRequest` in src/lib/api/client.ts unwraps. */
export function ok<T>(data: T, status = 200, headers?: HeadersInit) {
  return Response.json({ success: true, message: "OK", data }, { status, headers });
}

export function invalid(message: string) {
  return Response.json({ success: false, message }, { status: 422 });
}

/**
 * Turns a backend failure into a response the web client understands. Client-facing statuses
 * (422/429/503, and 504 for timeouts) are kept, with `Retry-After`; anything else is a generic 502.
 * Responses never contain the backend URL, stack traces or upstream details; those only go to the
 * server logs.
 */
export function fail(error: unknown) {
  if (error instanceof BackendError && [422, 429, 503, 504].includes(error.status)) {
    if (error.status >= 500) console.warn("[backend proxy]", error.message, error.cause ?? "");
    const headers: HeadersInit = error.retryAfter ? { "Retry-After": error.retryAfter } : {};
    return Response.json({ success: false, message: error.message }, { status: error.status, headers });
  }
  console.error("[backend proxy]", error);
  const status = error instanceof BackendConfigError ? 503 : 502;
  return Response.json({ success: false, message: "The service is temporarily unavailable." }, { status });
}
