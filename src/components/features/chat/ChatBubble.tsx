"use client";

import { FileText } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Link } from "@/components/i18n/navigation";
import { easeOutSoft } from "@/components/motion/variants";
import { cn } from "@/lib/utils";
import type { ChatMessage, LegalSource } from "@/types";

interface ChatBubbleProps {
  message: ChatMessage;
  author: string;
  sourceLabel: string;
  newTabHint: string;
  /** Embedded content such as service cards. */
  children?: ReactNode;
}

function SourceChip({ source, newTabHint }: { source: LegalSource; newTabHint: string }) {
  const content = (
    <>
      <FileText aria-hidden="true" size={13} strokeWidth={2} />
      {source.reference}
    </>
  );
  const classes = "inline-flex min-h-8 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-medium text-navy";
  if (!source.url) return <span className={classes}>{content}</span>;
  if (source.url.startsWith("/")) {
    return (
      <Link href={source.url} className={cn(classes, "hover:underline")}>
        {content}
      </Link>
    );
  }
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer" className={cn(classes, "hover:underline")}>
      {content}
      <span className="sr-only">{newTabHint}</span>
    </a>
  );
}

export function ChatBubble({ message, author, sourceLabel, newTabHint, children }: ChatBubbleProps) {
  const isUser = message.role === "user";

  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: easeOutSoft }}
      className={cn("rounded-3xl p-4 sm:p-5", isUser ? "w-fit max-w-[85%] bg-peach sm:max-w-[75%]" : "bg-surface")}
    >
      <p className="text-xs font-bold text-navy">
        {author}
        {message.label ? <span className="font-normal text-muted"> · {message.label}</span> : null}
      </p>
      <p className="mt-1.5 text-[0.9375rem] leading-8 whitespace-pre-line text-navy-deep">{message.content}</p>
      {message.sources?.length ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs">{sourceLabel}:</span>
          {message.sources.map((source) => (
            <SourceChip key={source.reference} source={source} newTabHint={newTabHint} />
          ))}
        </div>
      ) : null}
      {message.actions?.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {message.actions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="inline-flex min-h-10 items-center rounded-full bg-navy px-4 text-sm font-bold text-white hover:bg-navy-deep"
            >
              {action.label}
            </Link>
          ))}
        </div>
      ) : null}
      {children}
    </motion.li>
  );
}

export function TypingIndicator({ label }: { label: string }) {
  return (
    <li className="flex w-fit items-center gap-2 rounded-3xl bg-surface px-5 py-4" role="status">
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="size-2 rounded-full bg-muted"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </li>
  );
}
