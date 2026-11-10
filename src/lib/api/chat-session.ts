import { cacheLife } from "next/cache";
import { chatSession } from "@/data/chat";
import { apiRequest } from "@/lib/api/client";
import { USE_API } from "@/lib/constants";
import type { ChatSession } from "@/types";

/** Server-only: the opening transcript and suggested questions. */
export async function getChatSession(): Promise<ChatSession> {
  "use cache";
  cacheLife("hours");
  if (USE_API) return apiRequest<ChatSession>("/chat/session");
  return chatSession;
}
