"use client";

import { AnimatePresence } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ChatBubble, TypingIndicator } from "@/components/features/chat/ChatBubble";
import { ChatInput } from "@/components/features/chat/ChatInput";
import { ServiceCard } from "@/components/features/services/ServiceCard";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { Badge } from "@/components/ui/Badge";
import { createUserMessage, sendMessage } from "@/lib/api/chat";
import type { Messages } from "@/lib/i18n";
import type { ChatMessage, ChatSession, SupportService } from "@/types";

interface ChatWindowProps {
  session: ChatSession;
  services: SupportService[];
  t: Messages["chat"];
  servicesT: Messages["services"];
  common: Messages["common"];
}

export function ChatWindow({ session, services, t, servicesT, common }: ChatWindowProps) {
  const locale = useLocale();
  const [messages, setMessages] = useState<ChatMessage[]>(session.intro);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const logRef = useRef<HTMLOListElement>(null);
  const servicesById = new Map(services.map((s) => [s.id, s]));

  useEffect(() => {
    const log = logRef.current;
    if (log && messages.length > session.intro.length) log.scrollTo({ top: log.scrollHeight, behavior: "smooth" });
  }, [messages.length, pending, session.intro.length]);

  async function handleSend(content: string) {
    setError(false);
    setMessages((current) => [...current, createUserMessage(content)]);
    setPending(true);
    try {
      const reply = await sendMessage(content, locale);
      setMessages((current) => [...current, reply]);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="chat-window-title" className="rounded-card border border-border bg-white p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <h2 id="chat-window-title" className="flex items-center gap-2 font-bold text-navy">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-primary" />
          {t.windowTitle}
        </h2>
        <Badge tone="outline">{t.demoBadge}</Badge>
      </div>

      <ol
        ref={logRef}
        role="log"
        aria-label={t.conversationLabel}
        aria-live="polite"
        className="scrollbar-none mt-4 flex max-h-[38rem] flex-col gap-3 overflow-y-auto"
      >
        <AnimatePresence initial={false}>
          {messages.map((message) => {
            const linked = (message.serviceIds ?? []).map((id) => servicesById.get(id)).filter((s) => s !== undefined);
            return (
              <ChatBubble
                key={message.id}
                message={message}
                author={message.role === "user" ? t.you : t.assistant}
                sourceLabel={common.source}
                newTabHint={common.opensNewTab}
              >
                {linked.length ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {linked.map((service) => (
                      <ServiceCard
                        key={service.id}
                        service={service}
                        location={service.locationLabel ?? servicesT.national}
                        t={servicesT}
                        common={common}
                        compact
                      />
                    ))}
                  </div>
                ) : null}
              </ChatBubble>
            );
          })}
        </AnimatePresence>
        {pending ? <TypingIndicator label={t.typing} /> : null}
      </ol>

      {error ? (
        <p role="alert" className="mt-3 text-sm text-accent">
          {t.error}
        </p>
      ) : null}

      <div className="mt-5">
        <p className="text-xs font-bold text-navy">{t.alsoAsk}</p>
        <ul className="mt-2 grid gap-2">
          {session.suggestedQuestions.map((question) => (
            <li key={question}>
              <button
                type="button"
                disabled={pending}
                onClick={() => handleSend(question)}
                className="min-h-11 w-full rounded-full bg-surface px-5 py-2 text-start text-sm text-navy transition-colors hover:bg-peach disabled:opacity-50"
              >
                {question}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5">
        <ChatInput label={t.inputLabel} placeholder={t.placeholder} sendLabel={t.send} disabled={pending} onSend={handleSend} />
        <p className="mt-3 text-xs leading-6">{t.disclaimer}</p>
      </div>
    </section>
  );
}
