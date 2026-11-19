"use client";

import { MessageCircleHeart } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Link, usePathname } from "@/components/i18n/navigation";
import { easeOutSoft } from "@/components/motion/variants";

interface ChatShortcutProps {
    label: string;
    hint: string;
}

/** Floating link to the chat, pinned to the bottom-end corner (mirrors in RTL). Hidden on the chat page. */
export function ChatShortcut({ label, hint }: ChatShortcutProps) {
    const pathname = usePathname();
    const visible = !pathname.startsWith("/chat");

    return (
        <AnimatePresence>
            {visible ? (
                <motion.div
                    key="chat-shortcut"
                    initial={{ opacity: 0, y: 16, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 16, scale: 0.9 }}
                    transition={{ duration: 0.35, ease: easeOutSoft }}
                    className="fixed end-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 sm:end-6 sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))]"
                >
                    <Link
                        href="/chat"
                        title={hint}
                        aria-label={`${label} — ${hint}`}
                        className="group inline-flex size-14 items-center justify-center gap-2 rounded-full bg-primary font-bold text-navy-deep shadow-soft ring-4 ring-white transition-[background-color,transform] duration-200 ease-out-soft hover:bg-primary-hover active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 sm:size-auto sm:min-h-13 sm:ps-4 sm:pe-5"
                    >
                        <span className="relative grid place-items-center">
                            <MessageCircleHeart aria-hidden="true" size={24} strokeWidth={2} />
                            <span
                                aria-hidden="true"
                                className="absolute -end-0.5 -top-0.5 size-2.5 rounded-full bg-navy ring-2 ring-primary group-hover:ring-primary-hover"
                            />
                        </span>
                        <span className="hidden text-sm sm:inline sm:text-[0.9375rem]">
                            {label}
                        </span>
                    </Link>
                </motion.div>
            ) : null}
        </AnimatePresence>
    );
}
