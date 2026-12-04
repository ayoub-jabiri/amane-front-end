import type { Locale } from "@/types";

/** Where the quick-exit button sends the user. Uses `location.replace` so Back doesn't return here. */
export const QUICK_EXIT_URL = "https://www.google.com";
/** Pressing Escape this many times within the window triggers a quick exit. */
export const QUICK_EXIT_ESC_PRESSES = 3;
export const QUICK_EXIT_WINDOW_MS = 1200;

/**
 * Chat, harassment map and support services come from the Himaya backend (through the same-origin
 * `/api/backend` proxy) when NEXT_PUBLIC_USE_API is "true"; otherwise static demo data is used.
 * Every other section (rights, violence types, pathway, stats) is always static.
 */
export const USE_API = process.env.NEXT_PUBLIC_USE_API === "true";
/** Same-origin proxy by default (see src/app/api/backend); the Laravel URL itself stays server-side. */
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api/backend";

/**
 * Timeouts, ordered so the innermost one fires first: the proxy gives up on the backend after
 * BACKEND_TIMEOUT_MS and answers a clean 504 ("unavailable"), which reaches the browser before
 * its own API_CLIENT_TIMEOUT_MS abort (shown as a connection error) would.
 */
export const BACKEND_TIMEOUT_MS = 20_000;
export const API_CLIENT_TIMEOUT_MS = 25_000;

/** Simulated latency for the mocked chat endpoint. */
export const MOCK_CHAT_DELAY_MS = 900;
/** Matches the backend validation rule for `POST /chat`. */
export const CHAT_MAX_LENGTH = 2000;
/** The character counter appears once a message gets this close to the limit. */
export const CHAT_COUNTER_THRESHOLD = 200;
/** Cooldown after a 429 when the server doesn't send `Retry-After` (the API allows 10 messages/min). */
export const CHAT_RATE_LIMIT_COOLDOWN_S = 30;
/** Upper bound for any `Retry-After` cooldown shown to the user. */
export const CHAT_MAX_COOLDOWN_S = 120;
/** The backend keeps no conversation: the client resends the last turns with each message. */
export const CHAT_HISTORY_MAX_TURNS = 4;
/**
 * The assistant answers in the language it is written to, but less reliably in these: the chat
 * shows `chat.languageNotice` suggesting Arabic, Darija or French for legal questions.
 */
export const CHAT_LOW_ACCURACY_LOCALES: readonly Locale[] = ["zgh"];

/** Voice messages are recorded, turned into text, then edited and sent like typed questions. */
export const VOICE_MAX_SECONDS = 60;
/** Shorter recordings are ignored (an accidental tap). */
export const VOICE_MIN_SECONDS = 1;
/** The remaining time is shown once a recording gets this close to the limit. */
export const VOICE_WARNING_SECONDS = 10;
/** Upload limit of `POST /api/backend/chat/transcribe`; 60 s of Opus is well under it. */
export const VOICE_MAX_BYTES = 2 * 1024 * 1024;
/** Container types accepted by the proxy (codec parameters such as `;codecs=opus` are ignored). */
export const VOICE_MIME_TYPES = ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav"] as const;
/** Simulated latency for the mocked transcription. */
export const MOCK_TRANSCRIBE_DELAY_MS = 1200;

/** A harassment-map cell is shown as soon as it has this many published reports (the API decides in practice). */
export const MIN_PUBLISH_REPORTS = 1;
/**
 * Minimum delay before a new report counts towards a cell. Reports are published immediately
 * (the API's SAFETY_PUBLISH_DELAY_MINUTES defaults to 0); raise both together if the API delays them.
 */
export const MIN_REPORT_AGE_HOURS = 0;
/** Simulated per-session limit for anonymous reports in the offline demo only (the API enforces the real one). */
export const REPORT_RATE_LIMIT = 3;
export const REPORT_RATE_WINDOW_MS = 10 * 60 * 1000;

export const CONTENT_LAST_UPDATED = "2026-11-09";

/** Amane's WhatsApp chatbot: the link encoded in public/images/whatsapp-qr.png. */
export const WHATSAPP_URL = "https://wa.me/message/CLAHAU7QMDNMH1";
