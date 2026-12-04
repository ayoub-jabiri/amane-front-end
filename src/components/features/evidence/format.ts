import { localeConfig } from "@/lib/i18n";
import type { EvidenceReceipt } from "@/lib/schemas/evidence";
import type { Messages } from "@/lib/i18n";
import type { Locale } from "@/types";

/** `12.4 MB`, `850 KB`: the unit is the same in every language (Latin digits). */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** The receipt time, always in UTC (it is the legal reference), written in the visitor's language. */
export function formatUtc(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const tags = Intl.DateTimeFormat.supportedLocalesOf([...localeConfig[locale].intl]);
  const text = new Intl.DateTimeFormat(tags[0] ?? localeConfig[locale].htmlLang, { dateStyle: "long", timeStyle: "medium", timeZone: "UTC" }).format(date);
  return `${text} UTC`;
}

/** Plain-text receipt the visitor can save or print. */
export function receiptText(receipt: EvidenceReceipt, t: Messages["evidence"]["receipt"], locale: Locale): string {
  return [
    `Amane - ${t.title}`,
    "",
    `${t.reference}: ${receipt.reference_code}`,
    `${t.fingerprint}: ${receipt.file_hash}`,
    `${t.recordedAt}: ${receipt.recorded_at} (${formatUtc(receipt.recorded_at, locale)})`,
    `${t.file}: ${receipt.file_type} - ${formatBytes(receipt.file_size)}`,
    "",
    t.lead,
    "",
    ...t.advice.map((line, index) => `${index + 1}. ${line}`),
    "",
  ].join("\n");
}
