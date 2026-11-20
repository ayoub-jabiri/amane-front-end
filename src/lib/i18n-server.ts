import type { Metadata } from "next";
import { redirect as nextRedirect } from "next/navigation";
import { locale as localeParam } from "next/root-params";
import { defaultLocale, isLocale, localeConfig, localizeHref, locales, type Messages } from "@/lib/i18n";
import type { Locale } from "@/types";

/*
 * Server-only i18n: the active locale comes from the `[locale]` root segment, and only that
 * locale's dictionary is loaded (client components receive the slices they need as props).
 */

const loaders: Record<Locale, () => Promise<Messages>> = {
  ar: () => import("@/messages/ar").then((module) => module.ar),
  ary: () => import("@/messages/ary").then((module) => module.ary),
  zgh: () => import("@/messages/zgh").then((module) => module.zgh),
  en: () => import("@/messages/en").then((module) => module.en),
  fr: () => import("@/messages/fr").then((module) => module.fr),
};

export async function getLocale(): Promise<Locale> {
  const value = await localeParam();
  return isLocale(value) ? value : defaultLocale;
}

export async function getMessages(locale?: Locale): Promise<Messages> {
  return loaders[locale ?? (await getLocale())]();
}

/** `redirect` for locale-free paths: stays in the active language. */
export async function redirect(path: string): Promise<never> {
  nextRedirect(localizeHref(path, await getLocale()));
}

type MetaKey = Exclude<keyof Messages["meta"], "title" | "description">;

/**
 * Title, description and hreflang alternates for a page. `path` is the locale-free route
 * ("/map"); `page` picks the copy in `messages.meta`, or pass `title`/`description` directly.
 */
export async function getPageMetadata(
  path: string,
  page?: MetaKey | { title: string; description?: string },
): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getMessages(locale);
  const copy = typeof page === "string" ? t.meta[page] : page;
  return {
    ...(copy ? { title: copy.title, description: copy.description } : {}),
    alternates: {
      canonical: localizeHref(path, locale),
      languages: {
        ...Object.fromEntries(locales.map((code) => [localeConfig[code].htmlLang, localizeHref(path, code)])),
        "x-default": localizeHref(path, defaultLocale),
      },
    },
    openGraph: { locale: localeConfig[locale].ogLocale },
  };
}
