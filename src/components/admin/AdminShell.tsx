"use client";

import { LayoutDashboard, FileWarning, Flag, FileLock2, HeartHandshake, LifeBuoy, LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useAdminI18n } from "@/components/admin/AdminI18n";
import { AdminButton } from "@/components/admin/ui";
import { adminFetch } from "@/lib/admin/api";
import { ADMIN_HOME_PATH, ADMIN_LOGIN_PATH } from "@/lib/admin/session";
import type { AdminUser } from "@/lib/admin/types";
import { useAdminQuery } from "@/lib/admin/useAdminQuery";
import { cn } from "@/lib/utils";

const NAV = [
  { href: ADMIN_HOME_PATH, key: "overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/incidents", key: "reports", icon: FileWarning },
  { href: "/admin/flags", key: "flags", icon: Flag },
  { href: "/admin/centers", key: "centers", icon: LifeBuoy },
  { href: "/admin/community", key: "community", icon: HeartHandshake },
  { href: "/admin/evidences", key: "evidences", icon: FileLock2 },
] as const;

/** Sidebar layout of every admin page except the login. The session is validated on mount through GET /me. */
export function AdminShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useAdminI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const me = useAdminQuery<AdminUser>("/me");

  async function logout() {
    setLeaving(true);
    try {
      await adminFetch("/logout", { method: "POST" }).catch(() => undefined);
    } finally {
      window.location.assign(ADMIN_LOGIN_PATH);
    }
  }

  const nav = (
    <nav aria-label={t.nav.menu} className="flex flex-col gap-1">
      {NAV.map(({ href, key, icon: Icon, ...rest }) => {
        const active = "exact" in rest ? pathname === href : pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition-colors",
              active ? "bg-primary text-navy-deep" : "text-white/85 hover:bg-white/10",
            )}
          >
            <Icon size={18} aria-hidden="true" />
            {t.nav[key]}
          </Link>
        );
      })}
    </nav>
  );

  const sidebar = (
    <div className="flex h-full flex-col gap-6 bg-navy-deep p-4 text-white">
      <p className="px-2 pt-2 text-base font-bold">{t.brand}</p>
      {nav}
      <div className="mt-auto flex flex-col gap-3">
        <div className="flex items-center gap-2 px-2 text-xs text-white/70" role="group" aria-label={t.lang.switch}>
          {(["fr", "ar"] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              aria-pressed={lang === code}
              className={cn("rounded-full px-3 py-1 font-bold transition-colors", lang === code ? "bg-white text-navy-deep" : "hover:bg-white/10")}
            >
              {t.lang[code]}
            </button>
          ))}
        </div>
        {me.data ? (
          <p className="px-2 text-xs text-white/70">
            {t.nav.signedInAs} <span className="font-bold text-white">{me.data.name}</span>
          </p>
        ) : null}
        <AdminButton variant="secondary" onClick={logout} disabled={leaving} className="w-full">
          <LogOut size={16} aria-hidden="true" />
          {t.nav.logout}
        </AdminButton>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 md:block">{sidebar}</aside>

      {open ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" aria-label={t.common.close} className="absolute inset-0 bg-navy-deep/50" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 max-w-[85%]">{sidebar}</aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border bg-white px-4 py-3 md:hidden">
          <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={t.nav.menu} className="rounded-full p-2 text-navy hover:bg-surface">
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
          <span className="font-bold text-navy">{t.brand}</span>
        </header>
        <main id="admin-main" className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
