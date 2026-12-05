"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { Link } from "@/components/i18n/navigation";
import { cn } from "@/lib/utils";
import type { NavGroup } from "@/types";

interface NavDropdownProps {
    group: NavGroup;
    pathname: string;
    isActive: (pathname: string, href: string) => boolean;
    /** Shared trigger styling with the plain header links. */
    triggerClassName: (active: boolean) => string;
}

/** Disclosure for a group of header links (desktop). Same behaviour as the language switcher. */
export function NavDropdown({ group, pathname, isActive, triggerClassName }: NavDropdownProps) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLLIElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const listRef = useRef<HTMLUListElement>(null);
    const focusOnOpen = useRef<number | null>(null);
    const panelId = useId();
    const groupActive = group.items.some((item) => isActive(pathname, item.href));

    useEffect(() => {
        if (!open) return;
        if (focusOnOpen.current !== null) {
            const all = [...(listRef.current?.querySelectorAll<HTMLElement>("a") ?? [])];
            all.at(focusOnOpen.current)?.focus();
            focusOnOpen.current = null;
        }
        function onPointerDown(event: PointerEvent) {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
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

    function links() {
        return [...(listRef.current?.querySelectorAll<HTMLElement>("a") ?? [])];
    }

    function focusLink(index: number) {
        const all = links();
        all[(index + all.length) % all.length]?.focus();
    }

    function onTriggerKeyDown(event: KeyboardEvent) {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        if (open) {
            focusLink(event.key === "ArrowUp" ? -1 : 0);
            return;
        }
        focusOnOpen.current = event.key === "ArrowUp" ? -1 : 0;
        setOpen(true);
    }

    function onListKeyDown(event: KeyboardEvent) {
        const index = links().indexOf(document.activeElement as HTMLElement);
        const moves: Record<string, number> = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: -1 };
        if (!(event.key in moves)) return;
        event.preventDefault();
        focusLink(moves[event.key]);
    }

    function onBlur(event: FocusEvent) {
        if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
    }

    return (
        <li ref={rootRef} className="relative" onBlur={onBlur}>
            <button
                ref={triggerRef}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((value) => !value)}
                onKeyDown={onTriggerKeyDown}
                className={cn(triggerClassName(groupActive), "gap-1")}
            >
                {group.label}
                <ChevronDown
                    aria-hidden="true"
                    size={15}
                    className={cn("shrink-0 transition-transform motion-reduce:transition-none", open && "rotate-180")}
                />
            </button>

            <ul
                ref={listRef}
                id={panelId}
                hidden={!open}
                onKeyDown={onListKeyDown}
                className={cn(
                    "absolute start-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-border bg-white shadow-soft",
                    "transition-[opacity,translate] duration-200 ease-out-soft starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none",
                )}
            >
                {group.items.map((item, index) => {
                    const active = isActive(pathname, item.href);
                    return (
                        <li key={item.href} className={cn(index > 0 && "border-t border-border")}>
                            <Link
                                href={item.href}
                                aria-current={active ? "page" : undefined}
                                onClick={() => setOpen(false)}
                                className={cn(
                                    "flex min-h-11 w-full items-center px-4 text-start text-sm text-navy focus-visible:bg-surface focus-visible:outline-none",
                                    active ? "bg-surface font-bold" : "hover:bg-surface",
                                )}
                            >
                                {item.label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </li>
    );
}
