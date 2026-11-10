"use client";

import { Search } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { ArrowIcon } from "@/components/ui/TextLink";

interface ChatInputProps {
  label: string;
  placeholder: string;
  sendLabel: string;
  disabled?: boolean;
  onSend: (message: string) => void;
}

export function ChatInput({ label, placeholder, sendLabel, disabled, onSend }: ChatInputProps) {
  const [value, setValue] = useState("");
  const id = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = value.trim();
    if (!message || disabled) return;
    onSend(message);
    setValue("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2 rounded-full border border-border bg-white p-1.5 ps-4">
      <Search aria-hidden="true" size={18} strokeWidth={2} className="shrink-0 text-muted" />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="text"
        autoComplete="off"
        maxLength={500}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        className="min-h-11 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-navy-deep placeholder:text-muted focus:outline-none"
      />
      <Button type="submit" disabled={disabled || !value.trim()} rightIcon={<ArrowIcon />}>
        {sendLabel}
      </Button>
    </form>
  );
}
