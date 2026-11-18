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
} from "@/lib/i18n";
import { ar } from "@/messages/ar";
import { en } from "@/messages/en";
import { fr } from "@/messages/fr";

const ARABIC = /[\u0600-\u06FF]/;

describe("locale helpers", () => {
  it("maps Arabic to RTL and English/French to LTR", () => {
    expect(getDirection("ar")).toBe("rtl");
    expect(getDirection("en")).toBe("ltr");
    expect(getDirection("fr")).toBe("ltr");
  });

  it("splits and replaces the locale prefix, keeping query and hash", () => {
    expect(splitLocale("/fr/map/report")).toEqual({ locale: "fr", path: "/map/report" });
    expect(splitLocale("/map")).toEqual({ locale: null, path: "/map" });
    expect(localizeHref("/", "ar")).toBe("/ar");
    expect(localizeHref("/ar/map?view=list#top", "en")).toBe("/en/map?view=list#top");
    expect(localizeHref("/en", "fr")).toBe("/fr");
  });

  it("leaves external, protocol-relative and anchor links alone", () => {
    for (const href of ["https://adala.justice.gov.ma", "//cdn.example", "tel:8350", "#main"]) {
      expect(localizeHref(href, "fr")).toBe(href);
    }
  });
});

describe("locale detection (proxy)", () => {
  it("ranks Accept-Language by quality and maps Darija to Arabic", () => {
    expect(matchLocale("de-DE,fr;q=0.8,en;q=0.9")).toBe("en");
    expect(matchLocale("fr-MA,fr;q=0.9")).toBe("fr");
    expect(matchLocale("ary-MA")).toBe("ar");
    expect(matchLocale("de,es;q=0.5")).toBeNull();
    expect(matchLocale(null)).toBeNull();
  });

  it("prefers the saved cookie, then the browser, then Arabic", () => {
    expect(detectLocale({ cookie: "fr", acceptLanguage: "en" })).toBe("fr");
    expect(detectLocale({ cookie: "xx", acceptLanguage: "en-US" })).toBe("en");
    expect(detectLocale({ acceptLanguage: "es" })).toBe("ar");
    expect(detectLocale({})).toBe("ar");
  });
});

describe("localize", () => {
  it("resolves per-locale values deeply and keeps everything else", () => {
    const source = {
      id: "x",
      order: 2,
      title: { ar: "عنوان", en: "Title", fr: "Titre" },
      list: [{ label: { ar: "أ", en: "A", fr: "A" } }],
    };
    expect(localize<{ id: string; order: number; title: string; list: { label: string }[] }>(source, "fr")).toEqual({
      id: "x",
      order: 2,
      title: "Titre",
      list: [{ label: "A" }],
    });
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

describe("messages", () => {
  it.each([
    ["en", en],
    ["fr", fr],
  ])("%s has exactly the Arabic keys", (_, messages) => {
    expect(shapeOf(messages)).toEqual(shapeOf(ar));
  });

  it.each([
    ["en", en],
    ["fr", fr],
  ])("%s is fully translated", (_, messages) => {
    const untranslated = strings(messages).filter(([, text]) => ARABIC.test(text) || !text.trim());
    expect(untranslated).toEqual([]);
  });

  it.each([
    ["ar", ar],
    ["en", en],
    ["fr", fr],
  ])("%s title highlights appear in their lines", (_, messages) => {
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
  });
});

describe("static data", () => {
  const modules = { chat, harassment, navigation, pathway, rights, services, stats, violence };

  // Any Arabic outside a { ar, en, fr } record would show up untranslated on /en and /fr.
  it("keeps every Arabic string inside a complete per-locale record", () => {
    const problems: string[] = [];
    (function walk(node: unknown, path: string) {
      if (typeof node === "string") {
        if (ARABIC.test(node)) problems.push(`${path}: unlocalized "${node}"`);
        return;
      }
      if (!node || typeof node !== "object") return;
      if (isLocalized(node)) {
        const record = node as Localized<unknown>;
        for (const locale of locales) {
          if (locale === "ar") continue;
          for (const [subPath, text] of strings(record[locale], `${path}.${locale}`)) {
            if (ARABIC.test(text) || !text.trim()) problems.push(`${subPath}: "${text}"`);
          }
        }
        return;
      }
      for (const [key, item] of Object.entries(node)) walk(item, `${path}.${key}`);
    })(modules, "data");
    expect(problems).toEqual([]);
  });
});
