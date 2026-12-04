"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import { Check, Info, MessageCircleHeart, RotateCcw, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChatBubble, TypingIndicator } from "@/components/features/chat/ChatBubble";
import { ChatHelplines } from "@/components/features/chat/ChatHelplines";
import { ChatInput } from "@/components/features/chat/ChatInput";
import { ChatLocationToggle } from "@/components/features/chat/ChatLocationToggle";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { Button } from "@/components/ui/Button";
import {
  buildChatHistory,
  createUserMessage,
  describeChatError,
  sendMessage,
  validateChatMessage,
  type ChatErrorInfo,
  type ChatHistoryItem,
  type ChatLocation,
} from "@/lib/api/chat";
import { CHAT_LOW_ACCURACY_LOCALES, CHAT_MAX_LENGTH } from "@/lib/constants";
import type { Messages } from "@/lib/i18n";
import { interpolate } from "@/lib/utils";
import type { ChatMessage, SupportService } from "@/types";

interface ChatWindowProps {
  /** National helplines from the services directory (shown in the empty state and on 503). */
  helplines: SupportService[];
  t: Messages["chat"];
  servicesT: Messages["services"];
}

/** History lives only in this component's state: nothing is stored, and every visit starts empty. */
export function ChatWindow({ helplines, t, servicesT }: ChatWindowProps) {
  const locale = useLocale();
  const reduceMotion = useReducedMotion();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ChatErrorInfo | null>(null);
  /** The last message that failed, resent by "Try again" without adding a second bubble. */
  const [failed, setFailed] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  /** Opt-in position, kept in memory only and cleared with the conversation. */
  const [location, setLocation] = useState<ChatLocation | null>(null);
  const logRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const focusAfterReply = useRef(false);

  const isEmpty = messages.length === 0;
  const blocked = pending || cooldown > 0;

  useEffect(() => () => requestRef.current?.abort(), []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    const log = logRef.current;
    if (log && messages.length) log.scrollTo({ top: log.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });
  }, [messages.length, pending, reduceMotion]);

  // The textarea is disabled while pending, so focus is restored once it is enabled again.
  useEffect(() => {
    if (!pending && focusAfterReply.current) {
      focusAfterReply.current = false;
      inputRef.current?.focus();
    }
  }, [pending]);

  async function request(content: string, history: ChatHistoryItem[]) {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setError(null);
    setPending(true);
    try {
      const reply = await sendMessage(content, locale, { signal: controller.signal, location, history });
      if (controller.signal.aborted) return;
      setMessages((current) => [...current, reply]);
      setFailed(null);
    } catch (caught) {
      if (controller.signal.aborted) return;
      const info = describeChatError(caught);
      setError(info);
      setFailed(info.kind === "invalid" ? null : content);
      if (info.cooldown) setCooldown(info.cooldown);
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        focusAfterReply.current = true;
        setPending(false);
      }
    }
  }

  function handleSend(raw: string) {
    if (blocked) return;
    const validation = validateChatMessage(raw);
    if (!validation.ok) {
      setError({ kind: "invalid" });
      return;
    }
    // The history is the conversation before this message; the backend remembers nothing between calls.
    const history = buildChatHistory(messages);
    setMessages((current) => [...current, createUserMessage(validation.message)]);
    void request(validation.message, history);
  }

  function handleRetry() {
    // The failed message is the last bubble: it is resent, so it is not part of its own history.
    if (failed && !blocked) void request(failed, buildChatHistory(messages.slice(0, -1)));
  }

  function handleNewConversation() {
    requestRef.current?.abort();
    requestRef.current = null;
    setMessages([]);
    setError(null);
    setFailed(null);
    setPending(false);
    setLocation(null);
    inputRef.current?.focus();
  }

  const errorText = error ? interpolate(t.errors[error.kind], { max: CHAT_MAX_LENGTH }) : null;

  return (
    <section aria-labelledby="chat-window-title" className="rounded-card border border-border bg-white p-4 sm:p-6">
      <div className="flex min-h-10 items-center justify-between gap-3 border-b border-border pb-4">
        <h2 id="chat-window-title" className="flex items-center gap-2 font-bold text-navy">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-primary" />
          {t.windowTitle}
        </h2>
        {isEmpty && !error ? null : (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleNewConversation}
            leftIcon={<RotateCcw aria-hidden="true" size={16} strokeWidth={2} />}
          >
            {t.newConversation}
          </Button>
        )}
      </div>

      {isEmpty ? (
        <div className="mt-5 space-y-5">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-peach text-navy">
              <MessageCircleHeart aria-hidden="true" size={20} strokeWidth={2} />
            </span>
            <div>
              <p className="font-bold text-navy">{t.emptyTitle}</p>
              <p className="mt-1 text-sm leading-7">{t.emptyBody}</p>
            </div>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {t.helpItems.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm leading-6">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary text-navy-deep">
                  <Check aria-hidden="true" size={13} strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <div>
            <p className="text-xs font-bold text-navy">{t.startersLabel}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {t.starters.map((starter) => (
                <li key={starter}>
                  <button
                    type="button"
                    disabled={blocked}
                    onClick={() => handleSend(starter)}
                    className="min-h-11 rounded-full bg-surface px-5 py-2 text-start text-sm text-navy transition-colors hover:bg-peach disabled:opacity-50"
                  >
                    {starter}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {helplines.length ? (
            <div className="rounded-3xl bg-peach/60 p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-navy">
                <TriangleAlert aria-hidden="true" size={16} strokeWidth={2} />
                {t.emergencyTitle}
              </p>
              <p className="mt-1 text-sm leading-7">{t.emergencyBody}</p>
              <ChatHelplines helplines={helplines} callLabel={servicesT.call} className="mt-3" />
            </div>
          ) : null}
        </div>
      ) : null}

      <ol
        ref={logRef}
        role="log"
        aria-label={t.conversationLabel}
        aria-live="polite"
        className="scrollbar-none flex max-h-[38rem] flex-col gap-3 overflow-y-auto not-empty:mt-4"
      >
        <AnimatePresence initial={false}>
          {messages.map((message) => (
            <ChatBubble key={message.id} message={message} author={message.role === "user" ? t.you : t.assistant} />
          ))}
        </AnimatePresence>
        {pending ? <TypingIndicator label={t.typing} /> : null}
      </ol>

      {error ? (
        <div className="mt-4 rounded-3xl border border-accent/30 bg-accent/5 p-4">
          <p role="alert" className="text-sm leading-7 text-navy-deep">
            {errorText}
          </p>
          {cooldown > 0 ? (
            <p className="mt-1 text-xs font-bold text-accent">{interpolate(t.cooldown, { seconds: cooldown })}</p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {failed ? (
              <Button
                size="sm"
                variant="secondary"
                disabled={blocked}
                onClick={handleRetry}
                leftIcon={<RotateCcw aria-hidden="true" size={16} strokeWidth={2} />}
              >
                {t.retry}
              </Button>
            ) : null}
            {error.kind === "unavailable" ? (
              <Button href="/services" size="sm" variant="outline">
                {t.servicesLink}
              </Button>
            ) : null}
          </div>
          {error.kind === "unavailable" ? (
            <ChatHelplines helplines={helplines} callLabel={servicesT.call} className="mt-3" />
          ) : null}
        </div>
      ) : null}

      <div className="mt-5">
        <ChatInput
          label={t.inputLabel}
          placeholder={t.placeholder}
          sendLabel={t.send}
          hint={t.inputHint}
          counter={t.counter}
          voice={t.voice}
          disabled={pending}
          sendBlocked={cooldown > 0}
          onSend={handleSend}
          inputRef={inputRef}
        />
        <ChatLocationToggle location={location} onChange={setLocation} t={t.location} />
        {CHAT_LOW_ACCURACY_LOCALES.includes(locale) ? (
          <p className="mt-3 flex items-start gap-2 rounded-2xl bg-surface px-4 py-3 text-xs leading-6 text-navy">
            <Info aria-hidden="true" size={16} strokeWidth={2} className="mt-1 shrink-0" />
            {t.languageNotice}
          </p>
        ) : null}
        <p className="mt-3 text-xs leading-6">{t.disclaimer}</p>
      </div>
    </section>
  );
}
