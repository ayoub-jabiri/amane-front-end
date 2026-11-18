"use client";

import { Check, ChevronDown, Globe } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { defaultLocale, localeConfig, locales } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types";

interface LanguageSwitcherProps {
    label: string;
    comingSoon: string;
    current?: Locale;
    /** `popover` floats under the trigger (header); `inline` expands in place (mobile drawer). */
    variant?: "popover" | "inline";
    className?: string;
}

/**
 * Language disclosure: the trigger shows the current language, the panel lists every locale by
 * its native name. Only Arabic content exists for now, so the others are disabled "coming soon".
 */
export function LanguageSwitcher({
    label,
    comingSoon,
    current = defaultLocale,
    variant = "popover",
    className,
}: LanguageSwitcherProps) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelId = useId();
    const currentConfig = localeConfig[current];

    useEffect(() => {
        if (!open) return;
        function onPointerDown(event: PointerEvent) {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
        }
        function onKeyDown(event: KeyboardEvent) {
            if (event.key !== "Escape") return;
            // Not stopped: Escape must still count toward the triple-Escape quick exit.
            setOpen(false);
            triggerRef.current?.focus();
        }
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    return (
        <nav
            ref={rootRef}
            aria-label={label}
            className={cn("relative", variant === "popover" && "w-44", className)}
        >
            <button
                ref={triggerRef}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((value) => !value)}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-2xl border border-border bg-white px-4 text-sm text-navy shadow-soft transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
                <Globe aria-hidden="true" size={17} className="shrink-0 text-muted" />
                <span className="sr-only">{label}: </span>
                <span lang={currentConfig.htmlLang} className="flex-1 text-start">
                    {currentConfig.nativeName}
                </span>
                <ChevronDown
                    aria-hidden="true"
                    size={16}
                    className={cn(
                        "shrink-0 text-muted transition-transform motion-reduce:transition-none",
                        open && "rotate-180",
                    )}
                />
            </button>

            <ul
                id={panelId}
                hidden={!open}
                className={cn(
                    "overflow-hidden rounded-2xl border border-border bg-white shadow-soft",
                    variant === "popover"
                        ? "absolute inset-x-0 top-full z-40 mt-2"
                        : "mt-2",
                )}
            >
                {locales.map((locale, index) => {
                    const config = localeConfig[locale];
                    const isCurrent = locale === current;
                    return (
                        <li
                            key={locale}
                            className={cn(index > 0 && "border-t border-border")}
                        >
                            <button
                                type="button"
                                lang={config.htmlLang}
                                dir={config.dir}
                                aria-current={isCurrent ? "true" : undefined}
                                disabled={!config.available}
                                onClick={() => {
                                    setOpen(false);
                                    triggerRef.current?.focus();
                                }}
                                className={cn(
                                    "flex min-h-11 w-full items-center gap-2 px-4 text-sm text-navy",
                                    isCurrent ? "bg-surface font-bold" : "hover:bg-surface",
                                    !config.available && "cursor-not-allowed",
                                )}
                            >
                                <span
                                    className={cn(
                                        "flex-1 text-start",
                                        !config.available && "opacity-60",
                                    )}
                                >
                                    {config.nativeName}
                                </span>
                                {isCurrent ? (
                                    <Check
                                        aria-hidden="true"
                                        size={16}
                                        className="shrink-0 text-muted"
                                    />
                                ) : null}
                                {!config.available ? (
                                    <span
                                        lang="ar"
                                        dir="rtl"
                                        className="shrink-0 rounded-full bg-peach px-2 py-0.5 text-[0.6875rem] font-bold text-navy"
                                    >
                                        {comingSoon}
                                    </span>
                                ) : null}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
