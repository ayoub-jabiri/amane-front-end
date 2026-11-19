"use client";

import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useDirection } from "@/components/i18n/LocaleProvider";
import { Link, usePathname } from "@/components/i18n/navigation";
import { easeOutSoft } from "@/components/motion/variants";
import { isActivePath } from "@/components/layout/Navbar";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/types";

interface MobileMenuProps {
    items: NavItem[];
    label: string;
    openLabel: string;
    closeLabel: string;
    /** Extra content at the bottom of the drawer (language switcher, notices). */
    footer?: ReactNode;
}

/** Slide-in navigation drawer for screens below `lg`. */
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

    // The drawer sits on the inline-start edge and slides in from it.
    const offscreen = useDirection() === "rtl" ? "100%" : "-100%";

    return (
        <div className="lg:hidden">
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

            <AnimatePresence>
                {open ? (
                    <>
                        <motion.div
                            key="backdrop"
                            className="fixed inset-0 z-[1000] bg-navy-deep/40"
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
                            className="fixed inset-y-0 start-0 z-50 flex w-[min(86vw,22rem)] flex-col bg-white p-6 shadow-soft"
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
                            <nav aria-label={label} className="mt-4 flex-1">
                                <ul className="flex flex-col gap-1">
                                    {items.map((item, index) => {
                                        const active = isActivePath(
                                            pathname,
                                            item.href
                                        );
                                        return (
                                            <motion.li
                                                key={item.href}
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{
                                                    delay: 0.08 + index * 0.04,
                                                    duration: 0.3,
                                                    ease: easeOutSoft,
                                                }}
                                            >
                                                <Link
                                                    href={item.href}
                                                    onClick={() =>
                                                        setOpen(false)
                                                    }
                                                    aria-current={
                                                        active
                                                            ? "page"
                                                            : undefined
                                                    }
                                                    className={cn(
                                                        "flex min-h-12 items-center rounded-2xl px-4 text-base transition-colors",
                                                        active
                                                            ? "bg-peach font-bold text-navy"
                                                            : "text-navy hover:bg-surface"
                                                    )}
                                                >
                                                    {item.label}
                                                </Link>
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
            </AnimatePresence>
        </div>
    );
}
