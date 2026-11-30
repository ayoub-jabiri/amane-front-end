import { CHAT_MAX_COOLDOWN_S, CHAT_MAX_LENGTH, CHAT_RATE_LIMIT_COOLDOWN_S } from "@/lib/constants";
import type { ChatMessage, Locale } from "@/types";
import { toApiError } from "../errors";

/** What the demo (./mock) and the real proxy calls (./index) both implement. */
export interface ChatImpl {
  /** `locale` only picks the demo answer; the model answers in the language the user writes in. */
  answer(message: string, locale: Locale, signal?: AbortSignal): Promise<string>;
}

export interface SendMessageOptions {
  /** Aborts the request (e.g. on unmount or "New conversation"); rejects with an `AbortError`. */
  signal?: AbortSignal;
  // A future `history` option (last few turns) can be added here once the backend accepts it.
}

export type ChatValidation = { ok: true; message: string } | { ok: false; reason: "empty" | "tooLong" };

export function validateChatMessage(raw: string): ChatValidation {
  const message = raw.trim();
  if (!message) return { ok: false, reason: "empty" };
  if (message.length > CHAT_MAX_LENGTH) return { ok: false, reason: "tooLong" };
  return { ok: true, message };
}

export type ChatErrorKind = "network" | "invalid" | "rateLimited" | "unavailable" | "generic";

export interface ChatErrorInfo {
  kind: ChatErrorKind;
  /** Seconds during which sending stays disabled (429, or 503 with `Retry-After`). */
  cooldown?: number;
}

/** Maps any error thrown by `sendMessage` to what the chat UI shows. */
export function describeChatError(error: unknown): ChatErrorInfo {
  const { kind, retryAfter } = toApiError(error);
  const cooldown = retryAfter === undefined ? undefined : Math.min(retryAfter, CHAT_MAX_COOLDOWN_S);
  switch (kind) {
    case "timeout":
    case "network":
      return { kind: "network" };
    case "invalid":
      return { kind: "invalid" };
    case "rateLimited":
      return { kind: "rateLimited", cooldown: cooldown || CHAT_RATE_LIMIT_COOLDOWN_S };
    case "unavailable":
      return cooldown ? { kind: "unavailable", cooldown } : { kind: "unavailable" };
    default:
      return { kind: "generic" };
  }
}

export function createId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createUserMessage(content: string): ChatMessage {
  return { id: createId(), role: "user", content };
}
