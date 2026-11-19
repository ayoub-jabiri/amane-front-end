import { BackendConfigError, BackendError } from "@/lib/server/backend";

/** `{ success, message, data }`: the envelope `apiRequest` in src/lib/api/client.ts unwraps. */
export function ok<T>(data: T, status = 200) {
  return Response.json({ success: true, message: "OK", data }, { status });
}

export function invalid(message: string) {
  return Response.json({ success: false, message }, { status: 422 });
}

/**
 * Turns a backend failure into a response the web client understands. Client-facing statuses
 * (422/429/503) are kept, with `Retry-After`; anything else is a generic 502 so backend internals
 * never reach the browser.
 */
export function fail(error: unknown) {
  if (error instanceof BackendError && [422, 429, 503].includes(error.status)) {
    const headers: HeadersInit = error.retryAfter ? { "Retry-After": error.retryAfter } : {};
    return Response.json({ success: false, message: error.message }, { status: error.status, headers });
  }
  console.error("[backend proxy]", error);
  const status = error instanceof BackendConfigError ? 503 : 502;
  return Response.json({ success: false, message: "The service is temporarily unavailable." }, { status });
}
