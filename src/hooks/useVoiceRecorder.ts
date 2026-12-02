"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { VOICE_MAX_SECONDS, VOICE_MIN_SECONDS } from "@/lib/constants";

export type VoiceRecorderStatus = "idle" | "requesting" | "recording" | "recorded";
export type VoiceRecorderError = "permissionDenied" | "noMicrophone" | "unsupported" | "tooShort" | "failed";

/** Opus in WebM (Chrome, Firefox, Android), else MP4/AAC (Safari, iOS). */
const MIME_CANDIDATES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

export function isVoiceRecordingSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof MediaRecorder !== "undefined"
  );
}

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder.isTypeSupported !== "function") return undefined;
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type));
}

function recorderError(error: unknown): VoiceRecorderError {
  const name = (error as { name?: unknown } | null)?.name;
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") {
    return "permissionDenied";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError" || name === "DevicesNotFoundError") {
    return "noMicrophone";
  }
  return "failed";
}

const stopTracks = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop());
const noSubscription = () => () => {};

interface Session {
  stream: MediaStream;
  recorder: MediaRecorder;
  timer?: ReturnType<typeof setInterval>;
  /** Set by `cancel`: the recording is thrown away when the recorder stops. */
  discard: boolean;
}

interface VoiceRecorderOptions {
  maxSeconds?: number;
  minSeconds?: number;
  /** Receives the finished recording; the hook then keeps no copy (`blob` stays `null`). */
  onRecorded?: (audio: Blob) => void;
}

/**
 * Records one voice message with `MediaRecorder`, without any UI. The microphone is requested only
 * by `start()` and released on stop, cancel, page hide and unmount. Recordings shorter than
 * `minSeconds` are dropped (`tooShort`); recording stops by itself at `maxSeconds`. The result goes
 * to `onRecorded`, or is kept in `blob` (status `recorded`) until `clear()`.
 */
export function useVoiceRecorder({
  maxSeconds = VOICE_MAX_SECONDS,
  minSeconds = VOICE_MIN_SECONDS,
  onRecorded,
}: VoiceRecorderOptions = {}) {
  const supported = useSyncExternalStore(noSubscription, isVoiceRecordingSupported, () => false);
  const [status, setStatus] = useState<VoiceRecorderStatus>("idle");
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<VoiceRecorderError | null>(null);
  const session = useRef<Session | null>(null);
  /** Bumped by every start and cancel, so a permission prompt answered too late is ignored. */
  const attempt = useRef(0);
  const requesting = useRef(false);
  const onRecordedRef = useRef(onRecorded);

  useEffect(() => {
    onRecordedRef.current = onRecorded;
  });
  const finish = useCallback((current: Session) => {
    clearInterval(current.timer);
    if (current.recorder.state !== "inactive") current.recorder.stop();
    stopTracks(current.stream);
  }, []);

  const stop = useCallback(() => {
    if (session.current) finish(session.current);
  }, [finish]);

  const cancel = useCallback(() => {
    attempt.current++;
    requesting.current = false;
    const current = session.current;
    session.current = null;
    if (current) {
      current.discard = true;
      finish(current);
    }
    setStatus("idle");
    setSeconds(0);
    setBlob(null);
  }, [finish]);

  const clear = useCallback(() => {
    setBlob(null);
    setSeconds(0);
    setStatus((current) => (current === "recorded" ? "idle" : current));
  }, []);

  const start = useCallback(async () => {
    if (session.current || requesting.current) return;
    setError(null);
    setBlob(null);
    setSeconds(0);
    if (!isVoiceRecordingSupported()) {
      setError("unsupported");
      return;
    }

    const token = ++attempt.current;
    requesting.current = true;
    setStatus("requesting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (caught) {
      if (token !== attempt.current) return;
      requesting.current = false;
      setError(recorderError(caught));
      setStatus("idle");
      return;
    }
    if (token !== attempt.current) {
      stopTracks(stream);
      return;
    }
    requesting.current = false;

    let recorder: MediaRecorder;
    try {
      const mimeType = pickMimeType();
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    } catch {
      stopTracks(stream);
      setError("failed");
      setStatus("idle");
      return;
    }

    const chunks: Blob[] = [];
    const startedAt = Date.now();
    const current: Session = { stream, recorder, discard: false };
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    recorder.onstop = () => {
      if (session.current === current) session.current = null;
      if (current.discard) return;
      if ((Date.now() - startedAt) / 1000 < minSeconds || !chunks.length) {
        setError("tooShort");
        setSeconds(0);
        setStatus("idle");
        return;
      }
      const audio = new Blob(chunks, { type: recorder.mimeType || chunks[0].type });
      const handOver = onRecordedRef.current;
      if (handOver) {
        setSeconds(0);
        setStatus("idle");
        handOver(audio);
        return;
      }
      setBlob(audio);
      setStatus("recorded");
    };
    recorder.onerror = () => {
      current.discard = true;
      finish(current);
      if (session.current === current) session.current = null;
      setError("failed");
      setSeconds(0);
      setStatus("idle");
    };
    current.timer = setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      setSeconds(Math.min(maxSeconds, Math.floor(elapsed)));
      if (elapsed >= maxSeconds) finish(current);
    }, 250);

    session.current = current;
    recorder.start();
    setStatus("recording");
  }, [finish, maxSeconds, minSeconds]);

  // Releases the microphone when the page is hidden for good (bfcache) and on unmount (route change).
  useEffect(() => {
    window.addEventListener("pagehide", cancel);
    return () => {
      window.removeEventListener("pagehide", cancel);
      cancel();
    };
  }, [cancel]);

  return { status, seconds, start, stop, cancel, clear, blob, error, supported };
}
