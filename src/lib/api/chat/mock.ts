import { mockAnswer } from "@/data/chat";
import { MOCK_CHAT_DELAY_MS } from "@/lib/constants";
import type { Locale } from "@/types";
import type { ChatImpl } from "./logic";

const abortError = () => new DOMException("The chat request was aborted", "AbortError");

/** Demo answer in the page's language, after a short simulated delay. */
function answer(_message: string, locale: Locale, signal?: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const timer = setTimeout(() => resolve(mockAnswer[locale]), MOCK_CHAT_DELAY_MS);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(abortError());
      },
      { once: true },
    );
  });
}

export const mock = { answer } satisfies ChatImpl;
