"use client";

import { LoaderCircle, Mic, Search, ShieldCheck, Square, X } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { Button } from "@/components/ui/Button";
import { ArrowIcon } from "@/components/ui/TextLink";
import { useVoiceRecorder } from "@/hooks/useVoiceRecorder";
import { describeTranscribeError, transcribe, type VoiceErrorKind } from "@/lib/api/chat";
import { CHAT_COUNTER_THRESHOLD, CHAT_MAX_LENGTH, VOICE_MAX_SECONDS, VOICE_WARNING_SECONDS } from "@/lib/constants";
import type { Messages } from "@/lib/i18n";
import { cn, interpolate } from "@/lib/utils";

interface ChatInputProps {
  label: string;
  placeholder: string;
  sendLabel: string;
  /** Keyboard hint, announced to screen readers. */
  hint: string;
  /** e.g. "{count} / {max} characters". */
  counter: string;
  /** Voice message labels; the microphone button only appears where recording is supported. */
  voice: Messages["chat"]["voice"];
  /** Disables the whole field (while waiting for a reply). */
  disabled?: boolean;
  /** Keeps the field editable but prevents sending (e.g. during a rate-limit cooldown). */
  sendBlocked?: boolean;
  onSend: (message: string) => void;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
}

/** `75` -> `1:15`, isolated so the digits keep their order inside right-to-left text. */
function formatTime(seconds: number) {
  return `\u2068${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}\u2069`;
}

export function ChatInput({
  label,
  placeholder,
  sendLabel,
  hint,
  counter,
  voice,
  disabled,
  sendBlocked,
  onSend,
  inputRef,
}: ChatInputProps) {
  const locale = useLocale();
  const [value, setValue] = useState("");
  const [transcribing, setTranscribing] = useState(false);
  const [transcribeError, setTranscribeError] = useState<VoiceErrorKind | null>(null);
  const [transcribed, setTranscribed] = useState(false);
  const ownRef = useRef<HTMLTextAreaElement | null>(null);
  const fieldRef = inputRef ?? ownRef;
  const uploadRef = useRef<AbortController | null>(null);
  const focusAfterTranscript = useRef(false);
  const id = useId();
  const hintId = `${id}-hint`;
  const counterId = `${id}-counter`;

  const recorder = useVoiceRecorder({ onRecorded: (audio) => void upload(audio) });
  const recording = recorder.status === "recording";
  const voiceBusy = recorder.status === "requesting" || recording || transcribing;
  const voiceError = transcribeError ?? recorder.error;

  const showCounter = value.length >= CHAT_MAX_LENGTH - CHAT_COUNTER_THRESHOLD;
  const canSend = !disabled && !sendBlocked && !voiceBusy && value.trim().length > 0;

  useEffect(() => () => uploadRef.current?.abort(), []);

  // The textarea is disabled while transcribing, so focus moves to it once it is enabled again.
  useEffect(() => {
    if (!transcribing && focusAfterTranscript.current) {
      focusAfterTranscript.current = false;
      fieldRef.current?.focus();
    }
  }, [transcribing, fieldRef]);

  /** The audio only lives in this call: it is uploaded once and never stored. */
  async function upload(audio: Blob) {
    uploadRef.current?.abort();
    const controller = new AbortController();
    uploadRef.current = controller;
    setTranscribing(true);
    try {
      const text = await transcribe(audio, { locale, signal: controller.signal });
      if (controller.signal.aborted) return;
      // Never sent automatically: the transcript is placed in the field to be checked and edited.
      setValue((current) => (current.trim() ? `${current.trimEnd()} ${text}` : text).slice(0, CHAT_MAX_LENGTH));
      setTranscribed(true);
      focusAfterTranscript.current = true;
    } catch (caught) {
      if (controller.signal.aborted) return;
      setTranscribeError(describeTranscribeError(caught));
    } finally {
      if (uploadRef.current === controller) {
        uploadRef.current = null;
        setTranscribing(false);
      }
    }
  }

  function startRecording() {
    setTranscribeError(null);
    setTranscribed(false);
    void recorder.start();
  }

  function cancelVoice() {
    uploadRef.current?.abort();
    uploadRef.current = null;
    setTranscribing(false);
    recorder.cancel();
    fieldRef.current?.focus();
  }

  function submit() {
    const message = value.trim();
    if (!message || !canSend) return;
    onSend(message);
    setValue("");
    setTranscribed(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Don't send while an IME (e.g. Arabic or CJK input) is still composing.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    submit();
  }

  const remaining = VOICE_MAX_SECONDS - recorder.seconds;
  /** Spoken on each step, never on every timer tick. */
  const announcement = transcribing
    ? voice.transcribing
    : recorder.status === "requesting"
      ? voice.requesting
      : recording
        ? interpolate(voice.recording, { time: "" }).trim()
        : transcribed
          ? voice.ready
          : "";

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex items-end gap-2 rounded-[1.75rem] border border-border bg-white p-1.5 ps-4">
        <Search aria-hidden="true" size={18} strokeWidth={2} className="mb-3 shrink-0 text-muted" />
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <textarea
          id={id}
          ref={fieldRef}
          rows={1}
          autoComplete="off"
          maxLength={CHAT_MAX_LENGTH}
          value={value}
          disabled={disabled || transcribing}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-describedby={showCounter ? `${hintId} ${counterId}` : hintId}
          className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-[0.9375rem] leading-6 text-navy-deep placeholder:text-muted focus:outline-none disabled:opacity-60"
        />
        {recorder.supported ? (
          <button
            type="button"
            onClick={recording ? recorder.stop : startRecording}
            disabled={recording ? false : disabled || voiceBusy}
            aria-label={recording ? voice.stop : voice.start}
            aria-busy={transcribing || undefined}
            className={cn(
              "grid size-11 shrink-0 place-items-center rounded-full transition-colors disabled:pointer-events-none disabled:opacity-50",
              recording ? "bg-accent text-white hover:bg-accent/90" : "text-navy hover:bg-surface",
            )}
          >
            {transcribing ? (
              <LoaderCircle aria-hidden="true" size={20} strokeWidth={2} className="motion-safe:animate-spin" />
            ) : recording ? (
              <Square aria-hidden="true" size={16} strokeWidth={2.5} fill="currentColor" />
            ) : (
              <Mic aria-hidden="true" size={20} strokeWidth={2} />
            )}
          </button>
        ) : null}
        <Button type="submit" disabled={!canSend} rightIcon={<ArrowIcon />}>
          {sendLabel}
        </Button>
      </div>

      {voiceBusy ? (
        <div className="mt-2 rounded-3xl bg-peach/60 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {recording ? (
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-accent motion-safe:animate-pulse" />
            ) : (
              <LoaderCircle aria-hidden="true" size={16} strokeWidth={2} className="shrink-0 text-navy motion-safe:animate-spin" />
            )}
            <p className="text-sm font-bold text-navy tabular-nums">
              {transcribing
                ? voice.transcribing
                : recording
                  ? interpolate(voice.recording, { time: formatTime(recorder.seconds) })
                  : voice.requesting}
            </p>
            {recording && remaining <= VOICE_WARNING_SECONDS ? (
              <p className="text-xs font-bold text-accent tabular-nums">
                {interpolate(voice.remaining, { seconds: remaining })}
              </p>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              onClick={cancelVoice}
              className="ms-auto"
              leftIcon={<X aria-hidden="true" size={16} strokeWidth={2} />}
            >
              {voice.cancel}
            </Button>
          </div>
          <p className="mt-1 flex items-start gap-2 text-xs leading-5 text-navy">
            <ShieldCheck aria-hidden="true" size={14} strokeWidth={2} className="mt-0.5 shrink-0" />
            {voice.privacy}
          </p>
        </div>
      ) : null}

      <p aria-live="polite" className={transcribed && !voiceBusy ? "mt-2 text-xs leading-5 text-muted" : "sr-only"}>
        {announcement}
      </p>
      {voiceError ? (
        <p role="alert" className="mt-2 rounded-2xl bg-accent/5 px-4 py-2 text-xs leading-6 text-navy-deep">
          {interpolate(voice.errors[voiceError], { max: VOICE_MAX_SECONDS })}
        </p>
      ) : null}

      <p id={hintId} className="sr-only">
        {hint}
      </p>
      {showCounter ? (
        <p
          id={counterId}
          className={cn("mt-2 text-end text-xs", value.length >= CHAT_MAX_LENGTH ? "font-bold text-accent" : "text-muted")}
        >
          {interpolate(counter, { count: value.length, max: CHAT_MAX_LENGTH })}
        </p>
      ) : null}
    </form>
  );
}
