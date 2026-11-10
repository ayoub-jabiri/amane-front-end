import { fallbackReply, mockReplies } from "@/data/chat";
import { apiRequest } from "@/lib/api/client";
import { MOCK_CHAT_DELAY_MS, USE_API } from "@/lib/constants";
import type { ChatMessage } from "@/types";

function createId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getMockReply(message: string): ChatMessage {
  const match = mockReplies.find(({ keywords }) =>
    keywords.some((keyword) => message.includes(keyword)),
  );
  return { id: createId(), role: "assistant", ...(match?.reply ?? fallbackReply) };
}

export function createUserMessage(content: string): ChatMessage {
  return { id: createId(), role: "user", content };
}

/** Client-safe. Simulates the future `POST /api/v1/chat`. */
export async function sendMessage(message: string): Promise<ChatMessage> {
  if (USE_API) {
    return apiRequest<ChatMessage>("/chat", {
      method: "POST",
      body: JSON.stringify({ message }),
    });
  }
  await wait(MOCK_CHAT_DELAY_MS);
  return getMockReply(message);
}
