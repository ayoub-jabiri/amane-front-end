import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { localeConfig } from "@/lib/i18n";
import type { Locale } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 4 → "04", matching the two-digit numbering used across the design. */
export function pad2(value: number) {
  return value.toString().padStart(2, "0");
}

const dateFormatters = new Map<Locale, Intl.DateTimeFormat>();

/** Long date in the locale's own format (Latin digits everywhere). */
export function formatDate(iso: string, locale: Locale) {
  let formatter = dateFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(localeConfig[locale].intl, {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    dateFormatters.set(locale, formatter);
  }
  return formatter.format(new Date(iso));
}

/** Fills `{name}` placeholders in a translated string; unknown placeholders are left as is. */
export function interpolate(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
