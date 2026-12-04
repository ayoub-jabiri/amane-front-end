import { describe, expect, it } from "vitest";
import * as chat from "@/data/chat";
import * as harassment from "@/data/harassment";
import * as navigation from "@/data/navigation";
import * as pathway from "@/data/pathway";
import * as rights from "@/data/rights";
import * as services from "@/data/services";
import * as stats from "@/data/stats";
import * as violence from "@/data/violence";
import {
  detectLocale,
  getDirection,
  isLocalized,
  localize,
  localizeHref,
  locales,
  matchLocale,
  splitLocale,
  type Localized,
  type Messages,
  type Translatable,
} from "@/lib/i18n";
import { ar } from "@/messages/ar";
import { ary } from "@/messages/ary";
import { en } from "@/messages/en";
import { fr } from "@/messages/fr";
import { zgh } from "@/messages/zgh";
import type { Locale } from "@/types";

const ARABIC = /[\u0600-\u06FF]/;
const TIFINAGH = /[\u2D30-\u2D7F]/;

/**
 * Official names and references kept as they are: identical to Arabic in Darija, and in their
 * official French form (no recognised Tifinagh one) in Amazigh.
 */
const OFFICIAL_NAMES = new Set([
  "وزارة العدل — بوابة عدالة",
  "القانون رقم 103.13 والقانون الجنائي.",
  "الاتحاد الوطني لنساء المغرب",
  "الجمعية الديمقراطية لنساء المغرب",
  "Kolna Maak — UNFM",
  "Union Nationale des Femmes du Maroc (UNFM)",
  "Association Démocratique des Femmes du Maroc (ADFM)",
  "Entraide Nationale",
  "Conseil régional des droits de l'homme (CRDH)",
  "Projet Aïcha — cartographie des services de prise en charge, région Béni Mellal-Khénifra",
]);

/** Text long enough to be a phrase (not a number, name or keyboard key) that must be translated. */
function isDescriptive(text: string, minWords: number) {
  return text.split(/\s+/).filter((word) => /\p{L}{2,}/u.test(word)).length >= minWords;
}

/** Problems with one translated string, by the rules of its script. */
function translationProblem(locale: Locale, text: string, arabic: string | undefined): string | null {
  if (!text.trim()) return "empty";
  if ((locale === "en" || locale === "fr" || locale === "zgh") && ARABIC.test(text)) return "Arabic script";
  if (OFFICIAL_NAMES.has(text)) return null;
  if (locale === "zgh" && isDescriptive(text, 2) && !TIFINAGH.test(text)) return "no Tifinagh";
  if (locale === "ary" && text === arabic && isDescriptive(text, 4)) return "same as Arabic";
  return null;
}

describe("locale helpers", () => {
  it("maps Arabic and Darija to RTL, Amazigh, English and French to LTR", () => {
    expect(getDirection("ar")).toBe("rtl");
    expect(getDirection("ary")).toBe("rtl");
    expect(getDirection("zgh")).toBe("ltr");
    expect(getDirection("en")).toBe("ltr");
    expect(getDirection("fr")).toBe("ltr");
  });

  it("splits and replaces the locale prefix, keeping query and hash", () => {
    expect(splitLocale("/fr/map/report")).toEqual({ locale: "fr", path: "/map/report" });
    expect(splitLocale("/ary/chat")).toEqual({ locale: "ary", path: "/chat" });
    expect(splitLocale("/zgh")).toEqual({ locale: "zgh", path: "/" });
    expect(splitLocale("/map")).toEqual({ locale: null, path: "/map" });
    expect(localizeHref("/", "ar")).toBe("/ar");
    expect(localizeHref("/ar/map?view=list#top", "en")).toBe("/en/map?view=list#top");
    expect(localizeHref("/en", "fr")).toBe("/fr");
    expect(localizeHref("/ary/rights#law", "zgh")).toBe("/zgh/rights#law");
    expect(localizeHref("/zgh", "ary")).toBe("/ary");
  });

  it("leaves external, protocol-relative and anchor links alone", () => {
    for (const href of ["https://adala.justice.gov.ma", "//cdn.example", "tel:19", "#main"]) {
      expect(localizeHref(href, "fr")).toBe(href);
    }
  });
});

describe("locale detection (proxy)", () => {
  it("ranks Accept-Language by quality", () => {
    expect(matchLocale("de-DE,fr;q=0.8,en;q=0.9")).toBe("en");
    expect(matchLocale("fr-MA,fr;q=0.9")).toBe("fr");
    expect(matchLocale("ar-MA,ar;q=0.9")).toBe("ar");
    expect(matchLocale("de,es;q=0.5")).toBeNull();
    expect(matchLocale(null)).toBeNull();
  });

  it("serves Darija and the Amazigh languages in their own locales", () => {
    expect(matchLocale("ary-MA")).toBe("ary");
    expect(matchLocale("ary,ar;q=0.9")).toBe("ary");
    for (const tag of ["zgh", "zgh-MA", "tzm-Latn-MA", "ber", "shi", "kab", "rif"]) {
      expect(matchLocale(`${tag},fr;q=0.8`)).toBe("zgh");
    }
  });

  it("prefers the saved cookie, then the browser, then Arabic", () => {
    expect(detectLocale({ cookie: "fr", acceptLanguage: "en" })).toBe("fr");
    expect(detectLocale({ cookie: "ary", acceptLanguage: "zgh" })).toBe("ary");
    expect(detectLocale({ cookie: "ar", acceptLanguage: "ary-MA" })).toBe("ar");
    expect(detectLocale({ cookie: "xx", acceptLanguage: "en-US" })).toBe("en");
    expect(detectLocale({ cookie: "tzm", acceptLanguage: "tzm" })).toBe("zgh");
    expect(detectLocale({ acceptLanguage: "es" })).toBe("ar");
    expect(detectLocale({})).toBe("ar");
  });
});

describe("localize", () => {
  const title = { ar: "عنوان", ary: "عنوان ديال", zgh: "ⴰⵣⵡⵍ", en: "Title", fr: "Titre" };

  it("resolves per-locale values deeply and keeps everything else", () => {
    const source = { id: "x", order: 2, title, list: [{ label: { ...title, fr: "A" } }] };
    expect(localize<{ id: string; order: number; title: string; list: { label: string }[] }>(source, "fr")).toEqual({
      id: "x",
      order: 2,
      title: "Titre",
      list: [{ label: "A" }],
    });
    expect(localize<string>(title, "zgh")).toBe("ⴰⵣⵡⵍ");
  });

  // Types and the data tests below reject incomplete records; this is only the runtime net.
  it("falls back zgh → fr → ar and ary → ar instead of showing nothing", () => {
    const partial = { ar: "عنوان", fr: "Titre", ary: " ", zgh: "" } as unknown as Translatable<string>;
    expect(localize<string>(partial, "zgh")).toBe("Titre");
    expect(localize<string>(partial, "ary")).toBe("عنوان");
    expect(localize<string>({ ar: "عنوان" } as unknown as Translatable<string>, "zgh")).toBe("عنوان");
  });
});

/** Same keys, nesting and array lengths as the Arabic source. */
function shapeOf(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shapeOf);
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shapeOf(item)]));
  return typeof value;
}

function strings(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([key, item]) => strings(item, `${path}.${key}`));
  return [];
}

const translations: [Locale, Messages][] = [
  ["ary", ary],
  ["zgh", zgh],
  ["en", en],
  ["fr", fr],
];

describe("messages", () => {
  it.each(translations)("%s has exactly the Arabic keys", (_, messages) => {
    expect(shapeOf(messages)).toEqual(shapeOf(ar));
  });

  it.each(translations)("%s is fully translated", (locale, messages) => {
    const arabic = new Map(strings(ar));
    const untranslated = strings(messages)
      .map(([path, text]) => [path, translationProblem(locale, text, arabic.get(path)), text])
      .filter(([, problem]) => problem);
    expect(untranslated).toEqual([]);
  });

  it.each([["ar", ar] as [Locale, Messages], ...translations])(
    "%s title highlights appear in their lines",
    (_, messages) => {
      const misses: string[] = [];
      (function walk(node: unknown, path: string) {
        if (!node || typeof node !== "object") return;
        const record = node as Record<string, unknown>;
        if (Array.isArray(record.titleLines) && typeof record.titleHighlight === "string") {
          if (!record.titleLines.some((line) => String(line).includes(record.titleHighlight as string)))
            misses.push(path);
        }
        for (const [key, item] of Object.entries(record)) walk(item, `${path}.${key}`);
      })(messages, "");
      expect(misses).toEqual([]);
    },
  );
});

describe("static data", () => {
  const modules = { chat, harassment, navigation, pathway, rights, services, stats, violence };

  // Arabic outside a record would show up untranslated on every other page; an incomplete or
  // untranslated record would rely on the runtime fallback.
  it("gives every text a complete, translated record in all five locales", () => {
    const problems: string[] = [];
    (function walk(node: unknown, path: string) {
      if (typeof node === "string") {
        if (ARABIC.test(node)) problems.push(`${path}: unlocalized "${node}"`);
        return;
      }
      if (!node || typeof node !== "object") return;
      if (isLocalized(node)) {
        const record = node as Localized<unknown>;
        const missing = locales.filter((locale) => !(locale in record));
        if (missing.length) problems.push(`${path}: missing ${missing.join(", ")}`);
        const arabic = new Map(strings(record.ar));
        for (const locale of locales) {
          if (locale === "ar" || !(locale in record)) continue;
          if (JSON.stringify(shapeOf(record[locale])) !== JSON.stringify(shapeOf(record.ar)))
            problems.push(`${path}.${locale}: different shape from ar`);
          for (const [subPath, text] of strings(record[locale])) {
            const problem = translationProblem(locale, text, arabic.get(subPath));
            if (problem) problems.push(`${path}.${locale}${subPath}: ${problem} "${text}"`);
          }
        }
        return;
      }
      for (const [key, item] of Object.entries(node)) walk(item, `${path}.${key}`);
    })(modules, "data");
    expect(problems).toEqual([]);
  });
});
