"use client";

import { Check, ChevronDown, Globe } from "lucide-react";
import { useRouter } from "next/navigation";
import {
    useEffect,
    useId,
    useRef,
    useState,
    type KeyboardEvent,
    type MouseEvent,
} from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { Link, usePathname } from "@/components/i18n/navigation";
import {
    LOCALE_COOKIE,
    LOCALE_COOKIE_MAX_AGE,
    localeConfig,
    localizeHref,
    locales,
    splitLocale,
} from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types";

interface LanguageSwitcherProps {
    label: string;
    /** `popover` floats over the page (header, footer); `inline` expands in place (mobile drawer). */
    variant?: "popover" | "inline";
    /** Popover side; `top` for the footer, where there is no room below. */
    placement?: "bottom" | "top";
    className?: string;
}

/** Saves the choice for the next visit to "/" (the proxy reads it). Language only — nothing personal. */
export function saveLocalePreference(locale: Locale) {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
}

/**
 * Language disclosure: the trigger shows the current language, the panel lists every locale by
 * its native name. Choosing one opens the same page (query and hash kept) in that language.
 */
export function LanguageSwitcher({
    label,
    variant = "popover",
    placement = "bottom",
    className,
}: LanguageSwitcherProps) {
    const current = useLocale();
    const pathname = usePathname();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const panelId = useId();
    const currentConfig = localeConfig[current];

    useEffect(() => {
        if (!open) return;
        function onPointerDown(event: PointerEvent) {
            if (!rootRef.current?.contains(event.target as Node))
                setOpen(false);
        }
        function onKeyDown(event: globalThis.KeyboardEvent) {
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

    function items() {
        return [...(listRef.current?.querySelectorAll<HTMLElement>("a") ?? [])];
    }

    function focusItem(index: number) {
        const all = items();
        all[(index + all.length) % all.length]?.focus();
    }

    function onTriggerKeyDown(event: KeyboardEvent) {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        setOpen(true);
        // The list is unhidden on the next render.
        requestAnimationFrame(() => focusItem(locales.indexOf(current)));
    }

    function onListKeyDown(event: KeyboardEvent) {
        const index = items().indexOf(document.activeElement as HTMLElement);
        const moves: Record<string, number> = {
            ArrowDown: index + 1,
            ArrowUp: index - 1,
            Home: 0,
            End: -1,
        };
        if (!(event.key in moves)) return;
        event.preventDefault();
        focusItem(moves[event.key]);
    }

    function select(event: MouseEvent<HTMLAnchorElement>, locale: Locale) {
        // Let the browser handle new-tab/window clicks on the plain link.
        if (
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0
        )
            return;
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        if (locale === current) return;
        saveLocalePreference(locale);
        const { path } = splitLocale(window.location.pathname);
        router.push(
            localizeHref(
                `${path}${window.location.search}${window.location.hash}`,
                locale
            ),
            {
                scroll: false,
            }
        );
    }

    return (
        <nav
            ref={rootRef}
            aria-label={label}
            className={cn(
                "relative",
                variant === "popover" && "w-44",
                className
            )}
        >
            <button
                ref={triggerRef}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((value) => !value)}
                onKeyDown={onTriggerKeyDown}
                className="flex w-[140px] min-h-11 items-center gap-2.5 rounded-2xl border border-border bg-white px-4 text-sm text-navy shadow-soft transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
                <Globe
                    aria-hidden="true"
                    size={17}
                    className="shrink-0 text-muted"
                />
                <span className="sr-only">{label}: </span>
                <span
                    lang={currentConfig.htmlLang}
                    className="flex-1 text-start"
                >
                    {currentConfig.nativeName}
                </span>
                <ChevronDown
                    aria-hidden="true"
                    size={16}
                    className={cn(
                        "shrink-0 text-muted transition-transform motion-reduce:transition-none",
                        open && "rotate-180"
                    )}
                />
            </button>

            <ul
                ref={listRef}
                id={panelId}
                hidden={!open}
                onKeyDown={onListKeyDown}
                className={cn(
                    "overflow-hidden rounded-2xl border border-border bg-white shadow-soft",
                    "transition-[opacity,translate] duration-200 ease-out-soft starting:opacity-0 motion-reduce:transition-none",
                    variant === "popover"
                        ? cn(
                              "absolute inset-x-0 z-40",
                              placement === "top"
                                  ? "bottom-full mb-2 starting:translate-y-1"
                                  : "top-full mt-2 starting:-translate-y-1"
                          )
                        : "mt-2"
                )}
            >
                {locales.map((locale, index) => {
                    const config = localeConfig[locale];
                    const isCurrent = locale === current;
                    return (
                        <li
                            key={locale}
                            className={cn(
                                index > 0 && "border-t border-border"
                            )}
                        >
                            <Link
                                href={pathname}
                                locale={locale}
                                hrefLang={config.htmlLang}
                                lang={config.htmlLang}
                                dir={config.dir}
                                aria-current={isCurrent ? "true" : undefined}
                                prefetch={false}
                                onClick={(event) => select(event, locale)}
                                className={cn(
                                    "flex min-h-11 w-full items-center gap-2 px-4 text-start text-sm text-navy focus-visible:bg-surface focus-visible:outline-none",
                                    isCurrent
                                        ? "bg-surface font-bold"
                                        : "hover:bg-surface"
                                )}
                            >
                                <span className="flex-1">
                                    {config.nativeName}
                                </span>
                                {isCurrent ? (
                                    <Check
                                        aria-hidden="true"
                                        size={16}
                                        className="shrink-0 text-muted"
                                    />
                                ) : null}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
