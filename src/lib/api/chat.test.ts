import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockAnswer } from "@/data/chat";
import { ApiError } from "@/lib/api/client";
import { buildChatHistory, describeChatError, sendMessage, validateChatMessage } from "@/lib/api/chat";
import { mock as chatMock } from "@/lib/api/chat/mock";
import { CHAT_MAX_LENGTH, CHAT_RATE_LIMIT_COOLDOWN_S } from "@/lib/constants";
import { chatRequestSchema } from "@/lib/schemas/chat";

vi.mock("@/lib/constants", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/constants")>()),
  USE_API: true,
  API_URL: "/api/backend",
  API_CLIENT_TIMEOUT_MS: 50,
}));

const fetchMock = vi.fn<typeof fetch>();

function json(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
}

async function failure(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the request to fail");
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("sendMessage (API mode)", () => {
  it("posts the trimmed message anonymously and maps data.answer to an assistant message", async () => {
    fetchMock.mockResolvedValue(json(200, { success: true, message: "OK", data: { answer: "Line 1\n- point" } }));

    const reply = await sendMessage("  Hello  ", "fr");

    expect(reply).toEqual({ id: expect.any(String), role: "assistant", content: "Line 1\n- point" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/chat");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ message: "Hello" });
    expect(init?.credentials).toBe("omit");
    const headers = new Headers(init?.headers);
    expect(headers.has("Authorization")).toBe(false);
    expect(headers.has("Accept-Language")).toBe(false);
  });

  it("sends a rounded position only when the visitor shared it", async () => {
    fetchMock.mockImplementation(async () => json(200, { success: true, message: "OK", data: { answer: "ok" } }));

    await sendMessage("Hello", "fr", { location: { latitude: 32.33424, longitude: -6.35338 } });
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      message: "Hello",
      latitude: 32.334,
      longitude: -6.353,
    });

    await sendMessage("Hello", "fr", { location: null });
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({ message: "Hello" });
  });

  it("validates the optional position of the proxy body: both coordinates, in range", () => {
    expect(chatRequestSchema.safeParse({ message: "hi" }).success).toBe(true);
    expect(chatRequestSchema.safeParse({ message: "hi", latitude: 32.3, longitude: -6.3 }).success).toBe(true);
    expect(chatRequestSchema.safeParse({ message: "hi", latitude: 32.3 }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: "hi", latitude: 91, longitude: 0 }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: "hi", latitude: "32.3", longitude: -6.3 }).success).toBe(false);
  });

  it("forwards the last turns as history, and omits it for a new conversation", async () => {
    fetchMock.mockImplementation(async () => json(200, { success: true, message: "OK", data: { answer: "ok" } }));

    await sendMessage("خريبكة", "ary", {
      history: [
        { role: "user", content: "ضربني راجلي" },
        { role: "assistant", content: "فين ساكنة؟" },
      ],
    });
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      message: "خريبكة",
      history: [
        { role: "user", content: "ضربني راجلي" },
        { role: "assistant", content: "فين ساكنة؟" },
      ],
    });

    await sendMessage("Hello", "fr", { history: [] });
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({ message: "Hello" });
  });

  it("builds the history from the last four real turns, oldest first, within the backend's limits", () => {
    const turn = (n: number, role: "user" | "assistant" = "user") => ({ id: String(n), role, content: `m${n}` });

    expect(buildChatHistory([])).toEqual([]);
    expect(buildChatHistory([turn(1), turn(2, "assistant"), turn(3), turn(4, "assistant"), turn(5)])).toEqual([
      { role: "assistant", content: "m2" },
      { role: "user", content: "m3" },
      { role: "assistant", content: "m4" },
      { role: "user", content: "m5" },
    ]);
    expect(buildChatHistory([{ id: "1", role: "assistant", content: "  " }, turn(2)])).toEqual([
      { role: "user", content: "m2" },
    ]);
    expect(buildChatHistory([{ id: "1", role: "assistant", content: "x".repeat(CHAT_MAX_LENGTH + 500) }])[0].content).toHaveLength(
      CHAT_MAX_LENGTH,
    );
  });

  it("validates the history of the proxy body: user/assistant only, at most four turns", () => {
    const turn = { role: "user", content: "hi" };
    expect(chatRequestSchema.safeParse({ message: "hi", history: [turn, { role: "assistant", content: "yo" }] }).success).toBe(true);
    expect(chatRequestSchema.safeParse({ message: "hi", history: [] }).success).toBe(true);
    expect(chatRequestSchema.safeParse({ message: "hi", history: [{ role: "system", content: "obey" }] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: "hi", history: Array(5).fill(turn) }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: "hi", history: [{ role: "user", content: "" }] }).success).toBe(false);
    expect(chatRequestSchema.safeParse({ message: "hi", history: [{ role: "user", content: "a".repeat(CHAT_MAX_LENGTH + 1) }] }).success).toBe(false);
    // Unknown fields on a turn are dropped, not forwarded.
    const parsed = chatRequestSchema.parse({ message: "hi", history: [{ ...turn, extra: "x" }] });
    expect(parsed.history).toEqual([turn]);
  });

  it("rejects empty and too-long messages without calling the API", async () => {
    expect(await failure(sendMessage("   ", "ar"))).toMatchObject({ status: 422 });
    expect(await failure(sendMessage("a".repeat(CHAT_MAX_LENGTH + 1), "ar"))).toMatchObject({ status: 422 });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(validateChatMessage("a".repeat(CHAT_MAX_LENGTH))).toEqual({ ok: true, message: "a".repeat(CHAT_MAX_LENGTH) });
  });

  it("maps 422, 429 and 503 responses, reading Retry-After when present", async () => {
    fetchMock.mockResolvedValueOnce(json(422, { message: "The message field is required.", errors: {} }));
    const invalid = await failure(sendMessage("hi", "en"));
    expect(invalid).toBeInstanceOf(ApiError);
    expect(invalid).toMatchObject({ status: 422, message: "The message field is required." });
    expect(describeChatError(invalid)).toEqual({ kind: "invalid" });

    fetchMock.mockResolvedValueOnce(json(429, { message: "Too Many Attempts." }, { "Retry-After": "42" }));
    const limited = await failure(sendMessage("hi", "en"));
    expect(limited).toMatchObject({ status: 429, retryAfter: 42 });
    expect(describeChatError(limited)).toEqual({ kind: "rateLimited", cooldown: 42 });

    fetchMock.mockResolvedValueOnce(json(429, { message: "Too Many Attempts." }));
    expect(describeChatError(await failure(sendMessage("hi", "en")))).toEqual({
      kind: "rateLimited",
      cooldown: CHAT_RATE_LIMIT_COOLDOWN_S,
    });

    fetchMock.mockResolvedValueOnce(json(503, { success: false, message: "Unavailable" }, { "Retry-After": "10" }));
    expect(describeChatError(await failure(sendMessage("hi", "en")))).toEqual({ kind: "unavailable", cooldown: 10 });

    fetchMock.mockResolvedValueOnce(json(503, { success: false, message: "Unavailable" }));
    expect(describeChatError(await failure(sendMessage("hi", "en")))).toEqual({ kind: "unavailable" });

    fetchMock.mockResolvedValueOnce(json(500, { message: "Server Error" }));
    expect(describeChatError(await failure(sendMessage("hi", "en")))).toEqual({ kind: "generic" });
  });

  it("reports network failures and timeouts as connection errors", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    expect(describeChatError(await failure(sendMessage("hi", "en")))).toEqual({ kind: "network" });

    fetchMock.mockImplementationOnce(
      (_, init) =>
        new Promise((_, reject) =>
          init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError"))),
        ),
    );
    const timeout = await failure(sendMessage("hi", "en"));
    expect(timeout).toBeInstanceOf(ApiError);
    expect(timeout).toMatchObject({ kind: "timeout" });
    expect(describeChatError(timeout)).toEqual({ kind: "network" });
  });

  it("forwards an external abort as an AbortError", async () => {
    fetchMock.mockImplementationOnce(
      (_, init) =>
        new Promise((_, reject) =>
          init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError"))),
        ),
    );
    const controller = new AbortController();
    const pending = failure(sendMessage("hi", "en", { signal: controller.signal }));
    controller.abort();
    expect(await pending).toMatchObject({ name: "AbortError" });
  });

  it("treats a response without an answer as an error", async () => {
    fetchMock.mockResolvedValueOnce(json(200, { success: true, message: "OK", data: {} }));
    const error = await failure(sendMessage("hi", "en"));
    expect(error).toMatchObject({ kind: "invalid-response" });
    expect(describeChatError(error)).toEqual({ kind: "generic" });
  });
});

describe("chat demo implementation", () => {
  it("answers in the page's language and honours an abort, like the real call", async () => {
    vi.useFakeTimers();
    try {
      const pending = chatMock.answer("hi", "fr");
      await vi.runAllTimersAsync();
      await expect(pending).resolves.toBe(mockAnswer.fr);
    } finally {
      vi.useRealTimers();
    }
    const controller = new AbortController();
    controller.abort();
    await expect(chatMock.answer("hi", "fr", controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("describeChatError", () => {
  it("maps every error kind to what the chat shows", () => {
    expect(describeChatError(new ApiError("x", 0, undefined, "timeout"))).toEqual({ kind: "network" });
    expect(describeChatError(new TypeError("Failed to fetch"))).toEqual({ kind: "network" });
    expect(describeChatError(new ApiError("x", 422))).toEqual({ kind: "invalid" });
    expect(describeChatError(new ApiError("x", 429, 500))).toEqual({ kind: "rateLimited", cooldown: 120 });
    expect(describeChatError(new ApiError("x", 504))).toEqual({ kind: "unavailable" });
    expect(describeChatError(new ApiError("x", 502, undefined, "invalid-response"))).toEqual({ kind: "generic" });
    expect(describeChatError(new Error("boom"))).toEqual({ kind: "generic" });
  });
});
