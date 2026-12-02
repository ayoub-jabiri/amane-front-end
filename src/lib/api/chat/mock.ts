import { mockAnswer, mockTranscript } from "@/data/chat";
import { MOCK_CHAT_DELAY_MS, MOCK_TRANSCRIBE_DELAY_MS } from "@/lib/constants";
import type { Locale } from "@/types";
import type { ChatImpl, TranscribeOptions } from "./logic";

const abortError = () => new DOMException("The chat request was aborted", "AbortError");

function delayed<T>(value: T, ms: number, signal?: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const timer = setTimeout(() => resolve(value), ms);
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

/** Demo answer in the page's language, after a short simulated delay. */
function answer(_message: string, locale: Locale, signal?: AbortSignal): Promise<string> {
  return delayed(mockAnswer[locale], MOCK_CHAT_DELAY_MS, signal);
}

/** A fixed sample question in the page's language; the audio itself is ignored. */
function transcribe(_audio: Blob, { locale, signal }: TranscribeOptions): Promise<string> {
  return delayed(mockTranscript[locale], MOCK_TRANSCRIBE_DELAY_MS, signal);
}

export const mock = { answer, transcribe } satisfies ChatImpl;
