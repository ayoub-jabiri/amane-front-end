import type { ar } from "@/messages/ar";
import type { Locale } from "@/types";

/*
 * Locale configuration and helpers shared by the server, the proxy and client components.
 * Server-only loading (messages, the active locale) lives in `lib/i18n-server.ts`.
 */

export type Direction = "rtl" | "ltr";

interface LocaleConfig {
    /** Name written in the language itself, as shown in the switcher. */
    nativeName: string;
    htmlLang: string;
    dir: Direction;
    /**
     * Tags tried in order by `Intl` (the first one the runtime supports wins). Latin digits in
     * every locale, as the Arabic UI already uses them.
     */
    intl: readonly string[];
    /** Open Graph `og:locale`. */
    ogLocale: string;
}

/** Also the order of the language switcher. */
export const locales: readonly Locale[] = ["ar", "ary", "zgh", "fr", "en"];
export const defaultLocale: Locale = "ar";

export const localeConfig: Record<Locale, LocaleConfig> = {
    ar: {
        nativeName: "العربية",
        htmlLang: "ar",
        dir: "rtl",
        intl: ["ar-MA-u-nu-latn"],
        ogLocale: "ar_MA",
    },
    // `Intl` has no Darija data, so dates use the Moroccan Arabic format.
    ary: {
        nativeName: "الدارجة",
        htmlLang: "ary",
        dir: "rtl",
        intl: ["ar-MA-u-nu-latn"],
        ogLocale: "ar_MA",
    },
    // Node and recent browsers have Amazigh (Tifinagh) month names; runtimes without them use the French format.
    zgh: {
        nativeName: "ⵜⴰⵎⴰⵣⵉⵖⵜ",
        htmlLang: "zgh",
        dir: "ltr",
        intl: ["zgh-MA-u-nu-latn", "fr-MA"],
        ogLocale: "zgh_MA",
    },
    en: {
        nativeName: "English",
        htmlLang: "en",
        dir: "ltr",
        intl: ["en-GB"],
        ogLocale: "en_GB",
    },
    fr: {
        nativeName: "Français",
        htmlLang: "fr",
        dir: "ltr",
        intl: ["fr-MA"],
        ogLocale: "fr_MA",
    },
};

/** Remembers the chosen language only — never anything about the person. */
export const LOCALE_COOKIE = "amane-locale";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
    return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function getDirection(locale: Locale): Direction {
    return localeConfig[locale].dir;
}

/** "/fr/map/report" → { locale: "fr", path: "/map/report" }; "/map" → { locale: null, path: "/map" }. */
export function splitLocale(pathname: string): { locale: Locale | null; path: string } {
    const [, first = "", ...rest] = pathname.split("/");
    if (!isLocale(first)) return { locale: null, path: pathname || "/" };
    return { locale: first, path: `/${rest.join("/")}` };
}

/**
 * Prefixes an internal href with the locale ("/map?x=1" → "/fr/map?x=1"), replacing any locale
 * already there. External URLs, `mailto:`/`tel:` links and in-page anchors are returned as is.
 */
export function localizeHref(href: string, locale: Locale): string {
    if (!href.startsWith("/") || href.startsWith("//")) return href;
    const match = /^([^?#]*)(.*)$/.exec(href)!;
    const { path } = splitLocale(match[1]);
    return `/${locale}${path === "/" ? "" : path}${match[2]}`;
}

/** Primary language subtags served by another locale: Darija variants and Amazigh languages. */
const LANGUAGE_ALIASES: Record<string, Locale> = {
    ary: "ary",
    zgh: "zgh",
    tzm: "zgh",
    ber: "zgh",
    shi: "zgh",
    kab: "zgh",
    rif: "zgh",
};

/** Best supported locale from an `Accept-Language` header, by quality, or null. */
export function matchLocale(acceptLanguage: string | null | undefined): Locale | null {
    if (!acceptLanguage) return null;
    const ranked = acceptLanguage
        .split(",")
        .map((part, index) => {
            const [tag, ...params] = part.trim().toLowerCase().split(";");
            const q = params.find((param) => param.trim().startsWith("q="));
            return { tag, q: q ? Number(q.trim().slice(2)) : 1, index };
        })
        .filter(({ tag, q }) => tag && q > 0)
        .sort((a, b) => b.q - a.q || a.index - b.index);
    for (const { tag } of ranked) {
        const primary = tag.split("-")[0];
        const candidate = LANGUAGE_ALIASES[primary] ?? primary;
        if (isLocale(candidate)) return candidate;
    }
    return null;
}

/** Detection order: saved preference cookie → Accept-Language → Arabic. */
export function detectLocale({
    cookie,
    acceptLanguage,
}: {
    cookie?: string | null;
    acceptLanguage?: string | null;
}): Locale {
    if (isLocale(cookie)) return cookie;
    return matchLocale(acceptLanguage) ?? defaultLocale;
}

type Widen<T> = T extends string
    ? string
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : T extends object
        ? { readonly [K in keyof T]: Widen<T[K]> }
        : T;

/** Shape of every dictionary, derived from the Arabic source of truth. */
export type Messages = Widen<typeof ar>;

/** One value per locale, e.g. `{ ar: "الرباط", ary: "الرباط", zgh: "…", fr: "Rabat", en: "Rabat" }`. */
export type Localized<T = string> = { readonly [L in Locale]: T };

/** Source shape of static data: any text may be given per locale; `localize` resolves it. */
export type Translatable<T> = T extends string
    ? T | Localized<T>
    : T extends readonly (infer U)[]
      ? readonly Translatable<U>[]
      : T extends object
        ? { [K in keyof T]: Translatable<T[K]> }
        : T;

/**
 * Where to look when a locale's value is missing or empty. Types and tests require complete
 * records; this is only a runtime safety net so no empty text ever reaches the page.
 */
export const localeFallbacks: Record<Locale, readonly Locale[]> = {
    ar: [],
    ary: ["ar"],
    zgh: ["fr", "ar"],
    fr: ["ar"],
    en: ["ar"],
};

/**
 * A per-locale record: only locale keys, Arabic (the source of truth) always included.
 * Completeness is enforced by `Localized` and by the i18n tests, not here.
 */
export function isLocalized(value: unknown): value is Localized<unknown> {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const keys = Object.keys(value);
    return keys.includes(defaultLocale) && keys.every((key) => isLocale(key));
}

/** Deeply replaces every per-locale value with the one for `locale`. */
export function localize<T>(value: Translatable<T>, locale: Locale): T {
    return resolve(value, locale) as T;
}

function isMissing(value: unknown) {
    return value === undefined || value === null || (typeof value === "string" && !value.trim());
}

function resolve(value: unknown, locale: Locale): unknown {
    if (Array.isArray(value)) return value.map((item) => resolve(item, locale));
    if (isLocalized(value)) {
        const record = value as Partial<Record<Locale, unknown>>;
        const found = [locale, ...localeFallbacks[locale]].find((code) => !isMissing(record[code]));
        return resolve(record[found ?? defaultLocale], locale);
    }
    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [key, resolve(item, locale)]),
        );
    }
    return value;
}
