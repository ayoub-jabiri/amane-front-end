"use client";

import { Link, usePathname } from "@/components/i18n/navigation";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/types";

/** `pathname` and `href` are locale-free ("/map"). */
export function isActivePath(pathname: string, href: string) {
    return href === "/"
        ? pathname === "/"
        : pathname === href || pathname.startsWith(`${href}/`);
}

interface NavbarProps {
    items: NavItem[];
    label: string;
}

/** Desktop navigation (≥ lg). */
export function Navbar({ items, label }: NavbarProps) {
    const pathname = usePathname();

    return (
        <nav aria-label={label} className="flex-1 hidden lg:block">
            <ul className="flex justify-center items-center gap-1">
                {items.map((item) => {
                    const active = isActivePath(pathname, item.href);
                    return (
                        <li key={item.href}>
                            <Link
                                href={item.href}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "relative inline-flex min-h-11 items-center rounded-full px-2 text-sm transition-colors duration-200 hover:text-navy",
                                    active
                                        ? "font-bold text-navy"
                                        : "text-muted",
                                    "after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:origin-center after:rounded-full after:bg-primary after:transition-transform after:duration-300 after:ease-out-soft",
                                    active
                                        ? "after:scale-x-100"
                                        : "after:scale-x-0 hover:after:scale-x-100"
                                )}
                            >
                                {item.label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
