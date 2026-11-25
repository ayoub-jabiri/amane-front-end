import { mockAnswer } from "@/data/chat";
import { ApiError, apiRequest } from "@/lib/api/client";
import {
  CHAT_MAX_COOLDOWN_S,
  CHAT_MAX_LENGTH,
  CHAT_RATE_LIMIT_COOLDOWN_S,
  CHAT_TIMEOUT_MS,
  MOCK_CHAT_DELAY_MS,
  USE_API,
} from "@/lib/constants";
import type { ChatMessage, Locale } from "@/types";

/** Thrown when the assistant takes longer than `CHAT_TIMEOUT_MS` to answer. */
export class ChatTimeoutError extends Error {
  constructor() {
    super("The chat request timed out");
    this.name = "ChatTimeoutError";
  }
}

export interface SendMessageOptions {
  /** Aborts the request (e.g. on unmount or "New conversation"); rejects with an `AbortError`. */
  signal?: AbortSignal;
  // A future `history` option (last few turns) can be added here once the backend accepts it.
}

/** Raw `data` of a successful `POST /chat`. */
interface ChatAnswer {
  answer: string;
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
  if (error instanceof ChatTimeoutError || error instanceof TypeError) return { kind: "network" };
  if (!(error instanceof ApiError)) return { kind: "generic" };
  const retryAfter = error.retryAfter === undefined ? undefined : Math.min(error.retryAfter, CHAT_MAX_COOLDOWN_S);
  switch (error.status) {
    case 422:
      return { kind: "invalid" };
    case 429:
      return { kind: "rateLimited", cooldown: retryAfter || CHAT_RATE_LIMIT_COOLDOWN_S };
    case 503:
    case 504:
      return retryAfter ? { kind: "unavailable", cooldown: retryAfter } : { kind: "unavailable" };
    default:
      return { kind: "generic" };
  }
}

function createId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function abortError() {
  return new DOMException("The chat request was aborted", "AbortError");
}

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(abortError());
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(abortError());
      },
      { once: true },
    );
  });
}

export function createUserMessage(content: string): ChatMessage {
  return { id: createId(), role: "user", content };
}

/**
 * Client-safe. Sends one message to the stateless `POST /chat` (anonymous: no token, no cookies)
 * and maps `data.answer` to a `ChatMessage`. The model answers in the language the user writes in;
 * `locale` only drives `Accept-Language` and the local mock.
 */
export async function sendMessage(
  message: string,
  locale: Locale,
  { signal }: SendMessageOptions = {},
): Promise<ChatMessage> {
  const validation = validateChatMessage(message);
  if (!validation.ok) throw new ApiError(`Invalid chat message (${validation.reason})`, 422);

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, CHAT_TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", forwardAbort, { once: true });

  try {
    let answer: string;
    if (USE_API) {
      const data = await apiRequest<ChatAnswer>("/chat", locale, {
        method: "POST",
        body: JSON.stringify({ message: validation.message }),
        credentials: "omit",
        signal: controller.signal,
      });
      if (typeof data?.answer !== "string" || !data.answer.trim()) {
        throw new ApiError("The chat response has no answer", 502);
      }
      answer = data.answer;
    } else {
      await wait(MOCK_CHAT_DELAY_MS, controller.signal);
      answer = mockAnswer[locale];
    }
    return { id: createId(), role: "assistant", content: answer };
  } catch (error) {
    if (timedOut) throw new ChatTimeoutError();
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", forwardAbort);
  }
}
