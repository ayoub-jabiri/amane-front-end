import { USE_API } from "@/lib/constants";
import type { ChatMessage, Locale } from "@/types";
import { ApiError } from "../errors";
import { createId, type SendMessageOptions, validateChatMessage } from "./logic";
import * as mock from "./mock";
import * as remote from "./remote";

export * from "./logic";

const impl = USE_API ? remote : mock;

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
