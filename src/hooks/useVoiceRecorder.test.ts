import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeMicrophone, removeFakeMicrophone } from "@/hooks/fakeMediaRecorder";
import { useVoiceRecorder } from "@/hooks/useVoiceRecorder";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  removeFakeMicrophone();
});

async function startRecording(options?: Parameters<typeof useVoiceRecorder>[0]) {
  const hook = renderHook(() => useVoiceRecorder(options));
  await act(async () => {
    await hook.result.current.start();
  });
  return hook;
}

describe("useVoiceRecorder", () => {
  it("goes idle -> recording -> recorded, counts seconds and releases the microphone", async () => {
    const { track, getUserMedia } = installFakeMicrophone();
    const { result } = await startRecording();
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(result.current.status).toBe("recording");

    act(() => vi.advanceTimersByTime(3_000));
    expect(result.current.seconds).toBe(3);

    act(() => result.current.stop());
    expect(result.current.status).toBe("recorded");
    expect(result.current.blob?.type).toBe("audio/webm;codecs=opus");
    expect(track.stop).toHaveBeenCalled();

    act(() => result.current.clear());
    expect(result.current.blob).toBeNull();
    expect(result.current.status).toBe("idle");
  });

  it("stops by itself at the maximum duration and hands the audio over", async () => {
    const { track } = installFakeMicrophone();
    const onRecorded = vi.fn();
    const { result } = await startRecording({ onRecorded });

    act(() => vi.advanceTimersByTime(60_000));
    expect(onRecorded).toHaveBeenCalledWith(expect.any(Blob));
    expect(result.current.status).toBe("idle");
    expect(result.current.blob).toBeNull();
    expect(track.stop).toHaveBeenCalled();
  });

  it("drops recordings under a second", async () => {
    installFakeMicrophone();
    const onRecorded = vi.fn();
    const { result } = await startRecording({ onRecorded });

    act(() => vi.advanceTimersByTime(500));
    act(() => result.current.stop());
    expect(result.current.error).toBe("tooShort");
    expect(result.current.status).toBe("idle");
    expect(onRecorded).not.toHaveBeenCalled();
  });

  it("cancel discards the audio and releases the microphone; so does unmounting", async () => {
    const { track } = installFakeMicrophone();
    const onRecorded = vi.fn();
    const { result } = await startRecording({ onRecorded });
    act(() => vi.advanceTimersByTime(5_000));
    act(() => result.current.cancel());
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("idle");
    expect(result.current.seconds).toBe(0);
    expect(onRecorded).not.toHaveBeenCalled();

    const other = await startRecording({ onRecorded });
    other.unmount();
    expect(track.stop).toHaveBeenCalledTimes(2);
    expect(onRecorded).not.toHaveBeenCalled();
  });

  it("reports an unsupported browser without asking for the microphone", async () => {
    const { result } = await startRecording();
    expect(result.current.supported).toBe(false);
    expect(result.current.error).toBe("unsupported");
    expect(result.current.status).toBe("idle");
  });

  it("maps a refused permission and a missing microphone", async () => {
    const { getUserMedia } = installFakeMicrophone();
    getUserMedia.mockRejectedValueOnce(new DOMException("denied", "NotAllowedError"));
    const denied = await startRecording();
    expect(denied.result.current.supported).toBe(true);
    expect(denied.result.current.error).toBe("permissionDenied");
    expect(denied.result.current.status).toBe("idle");

    getUserMedia.mockRejectedValueOnce(new DOMException("none", "NotFoundError"));
    const missing = await startRecording();
    expect(missing.result.current.error).toBe("noMicrophone");
  });
});
