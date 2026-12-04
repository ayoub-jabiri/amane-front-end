"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import {
  ADMIN_LANG_STORAGE_KEY,
  adminIntlLocale,
  adminMessages,
  isAdminLang,
  type AdminLang,
  type AdminMessages,
} from "@/lib/admin/messages";

interface AdminI18n {
  lang: AdminLang;
  dir: "ltr" | "rtl";
  t: AdminMessages;
  setLang: (lang: AdminLang) => void;
  formatDateTime: (iso: string | null | undefined) => string;
  formatDate: (iso: string | null | undefined, options?: Intl.DateTimeFormatOptions) => string;
}

const AdminI18nContext = createContext<AdminI18n | null>(null);

// The chosen language lives in localStorage (admin only, not the public site's locale cookie).
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readLang(): AdminLang {
  try {
    const saved = window.localStorage.getItem(ADMIN_LANG_STORAGE_KEY);
    return isAdminLang(saved) ? saved : "fr";
  } catch {
    return "fr";
  }
}

function writeLang(lang: AdminLang) {
  try {
    window.localStorage.setItem(ADMIN_LANG_STORAGE_KEY, lang);
  } catch {
    // Storage blocked: the choice then only lasts until reload.
  }
  listeners.forEach((listener) => listener());
}

export function AdminI18nProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribe, readLang, () => "fr" as AdminLang);
  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const formatDateTime = useCallback(
    (iso: string | null | undefined) =>
      iso ? new Intl.DateTimeFormat(adminIntlLocale[lang], { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)) : "—",
    [lang],
  );
  const formatDate = useCallback(
    (iso: string | null | undefined, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) =>
      iso ? new Intl.DateTimeFormat(adminIntlLocale[lang], options).format(new Date(iso)) : "—",
    [lang],
  );

  const value = useMemo<AdminI18n>(
    () => ({ lang, dir, t: adminMessages[lang], setLang: writeLang, formatDateTime, formatDate }),
    [lang, dir, formatDateTime, formatDate],
  );

  return (
    <AdminI18nContext.Provider value={value}>
      <div dir={dir} lang={lang} className="min-h-full">
        {children}
      </div>
    </AdminI18nContext.Provider>
  );
}

export function useAdminI18n(): AdminI18n {
  const value = useContext(AdminI18nContext);
  if (!value) throw new Error("useAdminI18n must be used inside <AdminI18nProvider>");
  return value;
}
