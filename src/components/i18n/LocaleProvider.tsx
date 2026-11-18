"use client";

import { createContext, useContext, type ReactNode } from "react";
import { defaultLocale, getDirection, type Messages } from "@/lib/i18n";
import type { Locale } from "@/types";

/** The few strings client-only boundaries (error.tsx) need; everything else arrives as props. */
export type ClientMessages = Pick<Messages, "states">;

interface LocaleContextValue {
  locale: Locale;
  messages: ClientMessages | null;
}

// Without a provider (unit tests) components fall back to the default locale.
const LocaleContext = createContext<LocaleContextValue>({ locale: defaultLocale, messages: null });

export function LocaleProvider({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: ClientMessages;
  children: ReactNode;
}) {
  return <LocaleContext value={{ locale, messages }}>{children}</LocaleContext>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext).locale;
}

export function useDirection() {
  return getDirection(useLocale());
}

export function useClientMessages(): ClientMessages {
  const { messages } = useContext(LocaleContext);
  if (!messages) throw new Error("useClientMessages must be used inside <LocaleProvider>.");
  return messages;
}
