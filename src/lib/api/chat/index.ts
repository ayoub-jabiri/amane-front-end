import { USE_API, VOICE_MAX_BYTES } from "@/lib/constants";
import { chatAnswerSchema, transcriptSchema } from "@/lib/schemas/chat";
import type { ChatMessage, Locale } from "@/types";
import { apiRequest } from "../client";
import { ApiError } from "../errors";
import {
  type ChatImpl,
  createId,
  noSpeechError,
  type SendMessageOptions,
  transcribeLanguage,
  type TranscribeOptions,
  validateChatMessage,
  voiceMimeType,
} from "./logic";
import { mock } from "./mock";

export * from "./logic";

/** Stateless `POST /chat` and multipart `POST /chat/transcribe` through the same-origin proxy. */
const remote: ChatImpl = {
  async answer(message, _locale, signal) {
    const data = await apiRequest("/chat", { method: "POST", body: { message }, schema: chatAnswerSchema, signal });
    return data.answer;
  },
  async transcribe(audio, { locale, signal }) {
    const form = new FormData();
    // A neutral file name: the proxy never forwards the original one anyway.
    form.append("audio", audio, "voice");
    const language = transcribeLanguage(locale);
    if (language) form.append("language", language);
    const data = await apiRequest("/chat/transcribe", { method: "POST", body: form, schema: transcriptSchema, signal });
    return data.text;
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

/**
 * Client-safe. Turns a recorded voice message into text, to be shown in the input for the user to
 * check and send (never sent automatically). The audio is not kept. Rejects with an `ApiError`
 * (use `describeTranscribeError`; nothing recognised is a 422), or with an `AbortError`.
 */
export async function transcribe(audio: Blob, options: TranscribeOptions): Promise<string> {
  if (audio.size > VOICE_MAX_BYTES) throw new ApiError("The recording is too large", 413);
  if (!voiceMimeType(audio.type)) throw new ApiError("Unsupported audio format", 415);
  const text = await impl.transcribe(audio, options);
  if (!text) throw noSpeechError();
  return text;
}
