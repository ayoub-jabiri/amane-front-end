// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/backend/chat/transcribe/route";
import { VOICE_MAX_BYTES } from "@/lib/constants";

const fetchMock = vi.fn<typeof fetch>();
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
const noParams = { params: Promise.resolve({}) };
const VISITOR = { "x-forwarded-for": "203.0.113.9", "sec-fetch-site": "same-origin" };

function voiceForm({ type = "audio/webm;codecs=opus", size = 2048, language }: { type?: string; size?: number; language?: string } = {}) {
  const form = new FormData();
  form.append("audio", new Blob([new Uint8Array(size)], { type }), "my-private-name.webm");
  if (language) form.append("language", language);
  return form;
}

const post = (body: BodyInit, headers: Record<string, string> = VISITOR) =>
  POST(new Request("http://local/api/backend/chat/transcribe", { method: "POST", body, headers }), noParams);

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("BACKEND_URL", "https://backend.test/api/v1");
  vi.stubEnv("BACKEND_PROXY_KEY", "");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("transcribe route", () => {
  it("forwards one renamed audio file with the language hint and returns the trimmed text", async () => {
    fetchMock.mockResolvedValue(json(200, { data: { text: "  How do I file a complaint?  " } }));
    const res = await post(voiceForm({ language: "ar" }));
    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({ text: "How do I file a complaint?" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(new URL(String(url)).pathname).toBe("/api/v1/chat/transcribe");
    const headers = new Headers(init?.headers);
    expect(headers.get("X-Forwarded-For")).toBe("203.0.113.9");
    expect(headers.get("Content-Type")).toBeNull();
    const sent = init?.body as FormData;
    const audio = sent.get("audio") as File;
    expect(audio.name).toBe("voice.webm");
    expect(audio.size).toBe(2048);
    expect(sent.get("language")).toBe("ar");
  });

  it("rejects a wrong content or audio type with 415 before calling the backend", async () => {
    expect((await post(JSON.stringify({ audio: "x" }), { ...VISITOR, "content-type": "application/json" })).status).toBe(415);
    expect((await post(voiceForm({ type: "video/mp4" }))).status).toBe(415);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects audio over the size limit with 413", async () => {
    expect((await post(voiceForm({ size: VOICE_MAX_BYTES + 1 }))).status).toBe(413);
    // Pre-encoded so the body stream can be cancelled mid-read (undici's FormData encoder can't).
    const encoded = new Response(voiceForm({ size: VOICE_MAX_BYTES + 64 * 1024 }));
    const contentType = encoded.headers.get("content-type") ?? "";
    const bytes = new Uint8Array(await encoded.arrayBuffer());
    expect((await post(bytes, { ...VISITOR, "content-type": contentType })).status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a form without exactly one audio file with 422", async () => {
    const empty = new FormData();
    empty.append("language", "fr");
    expect((await post(empty)).status).toBe(422);

    const twice = voiceForm();
    twice.append("audio", new Blob([new Uint8Array(10)], { type: "audio/webm" }));
    expect((await post(twice)).status).toBe(422);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses cross-site posts", async () => {
    expect((await post(voiceForm(), { ...VISITOR, "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes 429 and 503 on with Retry-After and never retries", async () => {
    for (const [status, retryAfter] of [[429, "60"], [503, "30"]] as const) {
      fetchMock.mockReset();
      fetchMock.mockResolvedValue(json(status, { message: "no" }, { "Retry-After": retryAfter }));
      const res = await post(voiceForm());
      expect(res.status).toBe(status);
      expect(res.headers.get("Retry-After")).toBe(retryAfter);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    }
  });

  it("answers 503 when an older backend has no transcription endpoint", async () => {
    fetchMock.mockResolvedValue(json(404, { message: "Not Found" }));
    expect((await post(voiceForm())).status).toBe(503);
  });
});
