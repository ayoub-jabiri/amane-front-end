import type { Locale } from "@/types";
import { ar } from "@/messages/ar";

interface LocaleConfig {
    label: string;
    /** Name written in the language itself, as shown in the switcher list. */
    nativeName: string;
    htmlLang: string;
    dir: "rtl" | "ltr";
    /** Content exists for this locale. Others are shown as "coming soon". */
    available: boolean;
}

export const locales: Locale[] = ["ar", "en", "fr"];
export const defaultLocale: Locale = "ar";

export const localeConfig: Record<Locale, LocaleConfig> = {
    ar: {
        label: "AR",
        nativeName: "العربية",
        htmlLang: "ar",
        dir: "rtl",
        available: true,
    },
    en: {
        label: "En",
        nativeName: "English",
        htmlLang: "en",
        dir: "ltr",
        available: false,
    },
    fr: {
        label: "FR",
        nativeName: "Français",
        htmlLang: "fr",
        dir: "ltr",
        available: false,
    },
};

export type Messages = typeof ar;

/** Only Arabic exists for now; add `ary`/`fr` dictionaries with the same shape later. */
export function getMessages(locale: Locale = defaultLocale): Messages {
    switch (locale) {
        default:
            return ar;
    }
}
