"use client";

import { Search } from "lucide-react";
import { useId, useState, type FormEvent, type KeyboardEvent, type Ref } from "react";
import { Button } from "@/components/ui/Button";
import { ArrowIcon } from "@/components/ui/TextLink";
import { CHAT_COUNTER_THRESHOLD, CHAT_MAX_LENGTH } from "@/lib/constants";
import { cn, interpolate } from "@/lib/utils";

interface ChatInputProps {
  label: string;
  placeholder: string;
  sendLabel: string;
  /** Keyboard hint, announced to screen readers. */
  hint: string;
  /** e.g. "{count} / {max} characters". */
  counter: string;
  /** Disables the whole field (while waiting for a reply). */
  disabled?: boolean;
  /** Keeps the field editable but prevents sending (e.g. during a rate-limit cooldown). */
  sendBlocked?: boolean;
  onSend: (message: string) => void;
  inputRef?: Ref<HTMLTextAreaElement>;
}

export function ChatInput({
  label,
  placeholder,
  sendLabel,
  hint,
  counter,
  disabled,
  sendBlocked,
  onSend,
  inputRef,
}: ChatInputProps) {
  const [value, setValue] = useState("");
  const id = useId();
  const hintId = `${id}-hint`;
  const counterId = `${id}-counter`;
  const showCounter = value.length >= CHAT_MAX_LENGTH - CHAT_COUNTER_THRESHOLD;
  const canSend = !disabled && !sendBlocked && value.trim().length > 0;

  function submit() {
    const message = value.trim();
    if (!message || !canSend) return;
    onSend(message);
    setValue("");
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

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex items-end gap-2 rounded-[1.75rem] border border-border bg-white p-1.5 ps-4">
        <Search aria-hidden="true" size={18} strokeWidth={2} className="mb-3 shrink-0 text-muted" />
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <textarea
          id={id}
          ref={inputRef}
          rows={1}
          autoComplete="off"
          maxLength={CHAT_MAX_LENGTH}
          value={value}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-describedby={showCounter ? `${hintId} ${counterId}` : hintId}
          className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-[0.9375rem] leading-6 text-navy-deep placeholder:text-muted focus:outline-none disabled:opacity-60"
        />
        <Button type="submit" disabled={!canSend} rightIcon={<ArrowIcon />}>
          {sendLabel}
        </Button>
      </div>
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
