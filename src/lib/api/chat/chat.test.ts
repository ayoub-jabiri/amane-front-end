import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { mockTranscript } from "@/data/chat";
import { VOICE_MAX_BYTES } from "@/lib/constants";
import { describeTranscribeError, transcribe, transcribeLanguage } from "./index";
import { mock } from "./mock";

afterEach(() => vi.useRealTimers());

const audio = (size = 10, type = "audio/webm;codecs=opus") => new Blob([new Uint8Array(size)], { type });

describe("transcribe", () => {
  it("resolves the mock with a plain string, like the remote call", async () => {
    vi.useFakeTimers();
    const pending = transcribe(audio(), { locale: "ary" });
    await vi.runAllTimersAsync();
    await expect(pending).resolves.toBe(mockTranscript.ary);
  });

  it("rejects oversized or unsupported audio before uploading", async () => {
    const spy = vi.spyOn(mock, "transcribe");
    await expect(transcribe(audio(VOICE_MAX_BYTES + 1), { locale: "en" })).rejects.toMatchObject({ status: 413 });
    await expect(transcribe(audio(10, "video/mp4"), { locale: "en" })).rejects.toMatchObject({ status: 415 });
    expect(spy).not.toHaveBeenCalled();
  });

  it("treats an empty transcript as a failure", async () => {
    vi.spyOn(mock, "transcribe").mockResolvedValue("");
    const error = await transcribe(audio(), { locale: "en" }).catch((caught: unknown) => caught);
    expect(describeTranscribeError(error)).toBe("failed");
  });

  it("maps errors and language hints", () => {
    expect(describeTranscribeError(new ApiError("big", 413))).toBe("tooLarge");
    expect(describeTranscribeError(new ApiError("slow down", 429))).toBe("rateLimited");
    expect(describeTranscribeError(new ApiError("down", 503))).toBe("unavailable");
    expect(describeTranscribeError(new TypeError("Failed to fetch"))).toBe("network");
    expect([transcribeLanguage("ary"), transcribeLanguage("fr"), transcribeLanguage("zgh")]).toEqual(["ar", "fr", undefined]);
  });
});
