import { USE_API } from "@/lib/constants";
import { chatAnswerSchema } from "@/lib/schemas/chat";
import type { ChatMessage, Locale } from "@/types";
import { apiRequest } from "../client";
import { ApiError } from "../errors";
import { type ChatImpl, createId, type SendMessageOptions, validateChatMessage } from "./logic";
import { mock } from "./mock";

export * from "./logic";

/** Stateless `POST /chat` through the same-origin proxy. */
const remote: ChatImpl = {
  async answer(message, _locale, signal) {
    const data = await apiRequest("/chat", { method: "POST", body: { message }, schema: chatAnswerSchema, signal });
    return data.answer;
  },
};

const impl: ChatImpl = USE_API ? remote : mock;

/**
 * Client-safe. Sends one message (anonymous: no token, no cookies) and returns the assistant's
 * reply. `locale` only picks the demo answer. Rejects with an `ApiError` (use `describeChatError`),
 * or with an `AbortError` when `signal` aborts.
 */
export async function sendMessage(
  message: string,
  locale: Locale,
  { signal }: SendMessageOptions = {},
): Promise<ChatMessage> {
  const validation = validateChatMessage(message);
  if (!validation.ok) throw new ApiError(`Invalid chat message (${validation.reason})`, 422);
  const content = await impl.answer(validation.message, locale, signal);
  return { id: createId(), role: "assistant", content };
}
