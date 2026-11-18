import { cacheLife } from "next/cache";
import { chatSession } from "@/data/chat";
import { apiRequest } from "@/lib/api/client";
import { USE_API } from "@/lib/constants";
import { localize } from "@/lib/i18n";
import type { ChatSession, Locale } from "@/types";

/** Server-only: the opening transcript and suggested questions. */
export async function getChatSession(locale: Locale): Promise<ChatSession> {
  "use cache";
  cacheLife("hours");
  if (USE_API) return apiRequest<ChatSession>("/chat/session", locale);
  return localize<ChatSession>(chatSession, locale);
}
