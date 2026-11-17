/** Where the quick-exit button sends the user. Uses `location.replace` so Back doesn't return here. */
export const QUICK_EXIT_URL = "https://www.google.com";
/** Pressing Escape this many times within the window triggers a quick exit. */
export const QUICK_EXIT_ESC_PRESSES = 3;
export const QUICK_EXIT_WINDOW_MS = 1200;

/** Static data is used unless NEXT_PUBLIC_USE_API is "true". */
export const USE_API = process.env.NEXT_PUBLIC_USE_API === "true";
/** e.g. http://127.0.0.1:8000/api/v1 */
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

/** Simulated latency for the mocked chat endpoint. */
export const MOCK_CHAT_DELAY_MS = 900;

/** A harassment-map cell is only shown once it has this many published reports. */
export const MIN_PUBLISH_REPORTS = 3;
/**
 * New reports wait at least this long before they can count towards a cell, so a fresh
 * report can't be linked to a recent visit. Enforced by the API (not the static demo).
 */
export const MIN_REPORT_AGE_HOURS = 24;
/** Simulated per-session limit for anonymous reports (the API enforces the real one). */
export const REPORT_RATE_LIMIT = 3;
export const REPORT_RATE_WINDOW_MS = 10 * 60 * 1000;

export const CONTENT_LAST_UPDATED = "2026-11-09";
