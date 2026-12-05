"use client";

import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useDirection } from "@/components/i18n/LocaleProvider";
import { Link, usePathname } from "@/components/i18n/navigation";
import { easeOutSoft } from "@/components/motion/variants";
import { isActivePath, isNavGroup } from "@/components/layout/Navbar";
import { cn } from "@/lib/utils";
import type { NavEntry, NavItem } from "@/types";

interface MobileMenuProps {
    items: NavEntry[];
    label: string;
    openLabel: string;
    closeLabel: string;
    /** Extra content at the bottom of the drawer (language switcher, notices). */
    footer?: ReactNode;
}

const noopSubscribe = () => () => {};

/** Slide-in navigation drawer for screens below `xl` (nine links need the width). */
export function MobileMenu({
    items,
    label,
    openLabel,
    closeLabel,
    footer,
}: MobileMenuProps) {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);
    const headingId = useId();

    function renderLink(item: NavItem) {
        const active = isActivePath(pathname, item.href);
        return (
            <Link
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                    "flex min-h-12 items-center rounded-2xl px-4 text-base transition-colors",
                    active ? "bg-peach font-bold text-navy" : "text-navy hover:bg-surface"
                )}
            >
                {item.label}
            </Link>
        );
    }

    function openMenu() {
        setOpen(true);
    }

    function closeMenu() {
        setOpen(false);
        triggerRef.current?.focus();
    }

    useEffect(() => {
        if (!open) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();

        function onKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setOpen(false);
                triggerRef.current?.focus();
            }
        }
        window.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    // The drawer sits on the inline-end edge, next to its trigger, and slides in from it.
    const offscreen = useDirection() === "rtl" ? "-100%" : "100%";
    // The header's backdrop-filter would trap `fixed` children inside it, so the drawer is portalled to <body>.
    const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

    return (
        <div className="xl:hidden">
            <button
                ref={triggerRef}
                type="button"
                onClick={openMenu}
                aria-expanded={open}
                aria-controls="mobile-menu"
                aria-label={openLabel}
                className="inline-flex size-11 items-center justify-center rounded-full text-navy hover:bg-surface"
            >
                <Menu aria-hidden="true" size={24} strokeWidth={1.75} />
            </button>

            {mounted ? createPortal(
            <AnimatePresence>
                {open ? (
                    <>
                        <motion.div
                            key="backdrop"
                            className="fixed inset-0 z-40 bg-navy-deep/40 xl:hidden"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            onClick={closeMenu}
                            aria-hidden="true"
                        />
                        <motion.div
                            key="panel"
                            id="mobile-menu"
                            ref={panelRef}
                            role="dialog"
                            aria-modal="true"
                            aria-label={label}
                            className="fixed inset-y-0 end-0 z-50 flex w-[min(86vw,22rem)] flex-col bg-white p-6 shadow-soft xl:hidden"
                            initial={{ x: offscreen, opacity: 0.6 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: offscreen, opacity: 0.6 }}
                            transition={{ duration: 0.35, ease: easeOutSoft }}
                        >
                            <div className="flex justify-end">
                                <button
                                    type="button"
                                    onClick={closeMenu}
                                    aria-label={closeLabel}
                                    className="inline-flex size-11 items-center justify-center rounded-full text-navy hover:bg-surface"
                                >
                                    <X
                                        aria-hidden="true"
                                        size={24}
                                        strokeWidth={1.75}
                                    />
                                </button>
                            </div>
                            <nav aria-label={label} className="mt-4 flex-1 overflow-y-auto">
                                <ul className="flex flex-col gap-1">
                                    {items.map((entry, index) => {
                                        const transition = {
                                            delay: 0.08 + index * 0.04,
                                            duration: 0.3,
                                            ease: easeOutSoft,
                                        };
                                        if (isNavGroup(entry)) {
                                            return (
                                                <motion.li
                                                    key={entry.label}
                                                    initial={{ opacity: 0, y: 8 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={transition}
                                                    className="py-1"
                                                >
                                                    <p
                                                        id={`${headingId}-${index}`}
                                                        className="px-4 pb-1 pt-2 text-xs font-bold text-muted"
                                                    >
                                                        {entry.label}
                                                    </p>
                                                    <ul
                                                        aria-labelledby={`${headingId}-${index}`}
                                                        className="flex flex-col gap-1 border-s-2 border-peach ms-4 ps-2"
                                                    >
                                                        {entry.items.map((item) => (
                                                            <li key={item.href}>{renderLink(item)}</li>
                                                        ))}
                                                    </ul>
                                                </motion.li>
                                            );
                                        }
                                        return (
                                            <motion.li
                                                key={entry.href}
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={transition}
                                            >
                                                {renderLink(entry)}
                                            </motion.li>
                                        );
                                    })}
                                </ul>
                            </nav>
                            {footer ? (
                                <div className="border-t border-border pt-5">
                                    {footer}
                                </div>
                            ) : null}
                        </motion.div>
                    </>
                ) : null}
            </AnimatePresence>,
            document.body
            ) : null}
        </div>
    );
}
