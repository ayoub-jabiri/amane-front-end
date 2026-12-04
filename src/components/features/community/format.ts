import { localeConfig } from "@/lib/i18n";
import { ApiError } from "@/lib/api/client";
import type { Locale } from "@/types";

const UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** "3 hours ago" in the visitor's language (first `Intl` tag the runtime supports, as for dates elsewhere). */
export function relativeTime(iso: string, locale: Locale, now = Date.now()): string {
  const tags = Intl.RelativeTimeFormat.supportedLocalesOf([...localeConfig[locale].intl]);
  const formatter = new Intl.RelativeTimeFormat(tags[0] ?? localeConfig[locale].htmlLang, { numeric: "auto" });
  const seconds = Math.round((Date.parse(iso) - now) / 1000);
  if (Number.isNaN(seconds)) return "";
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.trunc(seconds / size), unit);
  }
  return formatter.format(0, "second");
}

/** Fills `{name}` placeholders of a message template. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

export type WriteErrorKind = "contact" | "rateLimited" | "unavailable" | "invalid";

/** What to tell the visitor about a failed write (post or comment). */
export function writeErrorKind(error: unknown): WriteErrorKind {
  if (error instanceof ApiError) {
    if (error.kind === "rateLimited") return "rateLimited";
    if (error.kind === "invalid") return error.message.includes("contact-details") ? "contact" : "invalid";
  }
  return "unavailable";
}
