import { voiceMimeType, type VoiceMimeType } from "@/lib/api/chat/logic";
import { VOICE_MAX_BYTES } from "@/lib/constants";
import { backendTranscriptSchema } from "@/lib/schemas/backend";
import { transcribeLanguageSchema } from "@/lib/schemas/chat";
import { BackendError, backendRequest } from "@/lib/server/backend";
import { backendEndpoints } from "@/lib/server/endpoints";
import { route } from "@/lib/server/handler";

/** Same budget as the text chat: one backend call (BACKEND_TIMEOUT_MS), never retried. */
export const maxDuration = 30;

/** Room for the multipart boundaries and the `language` field around the audio. */
const FORM_OVERHEAD_BYTES = 16 * 1024;
const MAX_BODY_BYTES = VOICE_MAX_BYTES + FORM_OVERHEAD_BYTES;

/** The recogniser detects the format from the file name, so it is rebuilt from the checked type. */
const EXTENSIONS: Record<VoiceMimeType, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
};

const reject = (status: number, message: string) => Response.json({ success: false, message }, { status });

/** Reads the body into memory, stopping as soon as it exceeds `limit` (`null`), whatever Content-Length says. */
async function readLimited(request: Request, limit: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

/**
 * POST /api/backend/chat/transcribe  multipart { audio, language? }  ->  { text }
 *
 * Checks the upload before anything reaches the backend (415 type, 413 size, 422 shape), then
 * forwards it anonymously. The audio stays in memory, and neither it, its file name nor the
 * transcript is logged. 429/503 (with `Retry-After`) pass through; POSTs are never retried.
 */
export const POST = route({
  source: "none",
  run: async (_input, { request, ip }) => {
    // Browsers send this header; a cross-site form post must not spend the transcription quota.
    const site = request.headers.get("sec-fetch-site");
    if (site && site !== "same-origin") return reject(403, "Cross-site requests are not allowed");

    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
      return reject(415, "Expected multipart/form-data");
    }
    if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
      return reject(413, "The recording is too large");
    }
    const body = await readLimited(request, MAX_BODY_BYTES);
    if (!body) return reject(413, "The recording is too large");

    let form: FormData;
    try {
      form = await new Response(body, { headers: { "Content-Type": contentType } }).formData();
    } catch {
      return reject(422, "Invalid form data");
    }

    const files = form.getAll("audio");
    const audio = files[0];
    if (files.length !== 1 || typeof audio === "string") return reject(422, "Expected exactly one audio file");
    const mime = voiceMimeType(audio.type);
    if (!mime) return reject(415, "Unsupported audio format");
    if (audio.size > VOICE_MAX_BYTES) return reject(413, "The recording is too large");
    if (audio.size === 0) return reject(422, "The recording is empty");

    const upstream = new FormData();
    upstream.append("audio", audio, `voice.${EXTENSIONS[mime]}`);
    const language = transcribeLanguageSchema.safeParse(form.get("language"));
    if (language.success) upstream.append("language", language.data);

    try {
      const reply = await backendRequest(backendEndpoints.chatTranscribe, {
        method: "POST",
        body: upstream,
        ip,
        schema: backendTranscriptSchema,
      });
      return reply.data;
    } catch (error) {
      if (error instanceof BackendError) {
        if (error.status === 413 || error.status === 415) return reject(error.status, error.message);
        // Safety net: an older backend deployment without this route should read as "temporarily unavailable", not a raw 404.
        if (error.status === 404 || error.status === 405) {
          throw new BackendError("Voice transcription is not available on the backend", 503);
        }
      }
      throw error;
    }
  },
});
