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
    /** Tag used with `Intl`. Latin digits in every locale, as the Arabic UI already uses them. */
    intl: string;
    /** Open Graph `og:locale`. */
    ogLocale: string;
}

export const locales: readonly Locale[] = ["ar", "en", "fr"];
export const defaultLocale: Locale = "ar";

export const localeConfig: Record<Locale, LocaleConfig> = {
    ar: {
        nativeName: "العربية",
        htmlLang: "ar",
        dir: "rtl",
        intl: "ar-MA-u-nu-latn",
        ogLocale: "ar_MA",
    },
    en: {
        nativeName: "English",
        htmlLang: "en",
        dir: "ltr",
        intl: "en-GB",
        ogLocale: "en_GB",
    },
    fr: {
        nativeName: "Français",
        htmlLang: "fr",
        dir: "ltr",
        intl: "fr-MA",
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
        // Moroccan Arabic (Darija) is served by the Arabic content.
        const candidate = primary === "ary" ? "ar" : primary;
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

/** One value per locale, e.g. `{ ar: "الرباط", en: "Rabat", fr: "Rabat" }`. */
export type Localized<T = string> = { readonly [L in Locale]: T };

/** Source shape of static data: any text may be given per locale; `localize` resolves it. */
export type Translatable<T> = T extends string
    ? T | Localized<T>
    : T extends readonly (infer U)[]
      ? readonly Translatable<U>[]
      : T extends object
        ? { [K in keyof T]: Translatable<T[K]> }
        : T;

export function isLocalized(value: unknown): value is Localized<unknown> {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const keys = Object.keys(value);
    return keys.length === locales.length && locales.every((locale) => keys.includes(locale));
}

/** Deeply replaces every per-locale value with the one for `locale`. */
export function localize<T>(value: Translatable<T>, locale: Locale): T {
    return resolve(value, locale) as T;
}

function resolve(value: unknown, locale: Locale): unknown {
    if (Array.isArray(value)) return value.map((item) => resolve(item, locale));
    if (isLocalized(value)) return resolve(value[locale], locale);
    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [key, resolve(item, locale)]),
        );
    }
    return value;
}
