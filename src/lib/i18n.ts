import type { Locale } from "@/types";
import { ar } from "@/messages/ar";

interface LocaleConfig {
  label: string;
  htmlLang: string;
  dir: "rtl" | "ltr";
  /** Content exists for this locale. Others are shown as "coming soon". */
  available: boolean;
}

export const locales: Locale[] = ["ar", "ary", "fr"];
export const defaultLocale: Locale = "ar";

export const localeConfig: Record<Locale, LocaleConfig> = {
  ar: { label: "AR", htmlLang: "ar", dir: "rtl", available: true },
  ary: { label: "الدارجة", htmlLang: "ary", dir: "rtl", available: false },
  fr: { label: "FR", htmlLang: "fr", dir: "ltr", available: false },
};

export type Messages = typeof ar;

/** Only Arabic exists for now; add `ary`/`fr` dictionaries with the same shape later. */
export function getMessages(locale: Locale = defaultLocale): Messages {
  switch (locale) {
    default:
      return ar;
  }
}
