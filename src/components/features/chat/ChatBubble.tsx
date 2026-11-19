"use client";

import { motion, useReducedMotion } from "motion/react";
import { easeOutSoft } from "@/components/motion/variants";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/types";

interface ChatBubbleProps {
  message: ChatMessage;
  author: string;
}

export function ChatBubble({ message, author }: ChatBubbleProps) {
  const isUser = message.role === "user";

  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: easeOutSoft }}
      className={cn("rounded-3xl p-4 sm:p-5", isUser ? "w-fit max-w-[85%] bg-peach sm:max-w-[75%]" : "bg-surface")}
    >
      <p className="text-xs font-bold text-navy">{author}</p>
      {/* Plain text only: `dir="auto"` lets a French answer read LTR on the Arabic page (and vice versa). */}
      <p
        dir="auto"
        className="mt-1.5 text-start text-[0.9375rem] leading-8 break-words whitespace-pre-wrap text-navy-deep"
      >
        {message.content}
      </p>
    </motion.li>
  );
}

export function TypingIndicator({ label }: { label: string }) {
  const reduceMotion = useReducedMotion();

  return (
    <li className="flex w-fit items-center gap-2 rounded-3xl bg-surface px-5 py-4" role="status">
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="size-2 rounded-full bg-muted"
          animate={reduceMotion ? { opacity: 0.6 } : { opacity: [0.3, 1, 0.3] }}
          transition={reduceMotion ? { duration: 0 } : { duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </li>
  );
}
