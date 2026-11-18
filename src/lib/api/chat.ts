import { fallbackReply, mockReplies } from "@/data/chat";
import { apiRequest } from "@/lib/api/client";
import { MOCK_CHAT_DELAY_MS, USE_API } from "@/lib/constants";
import { localize } from "@/lib/i18n";
import type { ChatMessage, Locale } from "@/types";

function createId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getMockReply(message: string, locale: Locale): ChatMessage {
  const text = message.toLocaleLowerCase(locale);
  const match = mockReplies.find(({ keywords }) => keywords[locale].some((keyword) => text.includes(keyword)));
  const reply = localize<Omit<ChatMessage, "id" | "role">>(match?.reply ?? fallbackReply, locale);
  return { id: createId(), role: "assistant", ...reply };
}

export function createUserMessage(content: string): ChatMessage {
  return { id: createId(), role: "user", content };
}

/** Client-safe. Simulates the future `POST /api/v1/chat`; replies come back in `locale`. */
export async function sendMessage(message: string, locale: Locale): Promise<ChatMessage> {
  if (USE_API) {
    return apiRequest<ChatMessage>("/chat", locale, {
      method: "POST",
      body: JSON.stringify({ message, locale }),
    });
  }
  await wait(MOCK_CHAT_DELAY_MS);
  return getMockReply(message, locale);
}
