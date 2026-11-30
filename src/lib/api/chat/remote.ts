import { chatAnswerSchema } from "@/lib/schemas/chat";
import type { Locale } from "@/types";
import { apiRequest } from "../client";
import { endpoints } from "../endpoints";

/** Stateless `POST /chat` through the proxy. The model answers in the language the user writes in. */
export async function answer(message: string, _locale: Locale, signal?: AbortSignal): Promise<string> {
  const data = await apiRequest(endpoints.chat, { method: "POST", body: { message }, schema: chatAnswerSchema, signal });
  return data.answer;
}
