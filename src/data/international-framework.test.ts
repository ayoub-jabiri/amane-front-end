import { describe, expect, it } from "vitest";
import { internationalFramework, internationalFrameworkCopy } from "@/data/international-framework";
import { localize, locales } from "@/lib/i18n";
import type { InternationalInstrument } from "@/data/international-framework";

const ARABIC = /[\u0600-\u06FF]/;

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

describe("international framework on women's rights", () => {
  it("lists the 12 instruments in the order of the reference document", () => {
    expect(internationalFramework.map((item) => item.year)).toEqual([
      1945, 1948, 1952, 1957, 1962, 1966, 1979, 1975, 1980, 1985, 1994, 1995,
    ]);
    const ids = internationalFramework.map((item) => item.id);
    expect(new Set(ids).size).toBe(12);
  });

  it.each(locales)("has non-empty text in %s, with no Arabic script in Latin-script locales", (locale) => {
    const items = localize<InternationalInstrument[]>([...internationalFramework], locale);
    const all = [
      ...strings(items.map(({ title, focus, dateLabel, source }) => ({ title, focus, dateLabel, source }))),
      ...strings(localize(internationalFrameworkCopy, locale)),
    ];
    expect(all.length).toBeGreaterThan(0);
    for (const text of all) {
      expect(text.trim()).not.toBe("");
      if (locale === "en" || locale === "fr") expect(text).not.toMatch(ARABIC);
    }
  });

  it("states the CEDAW date and number of articles in Arabic, French and English", () => {
    const expected = { ar: "30 مادة", fr: "30 articles", en: "30 articles" } as const;
    for (const locale of ["ar", "fr", "en"] as const) {
      const cedaw = localize<InternationalInstrument[]>([...internationalFramework], locale).find((item) => item.id === "cedaw-1979")!;
      const text = `${cedaw.title} ${cedaw.dateLabel} ${cedaw.focus}`;
      expect(text).toContain("1979");
      expect(text).toContain(expected[locale]);
    }
  });

  it("only links official sources over https", () => {
    const urls = localize<InternationalInstrument[]>([...internationalFramework], "en").map((item) => item.source.url);
    for (const url of urls) {
      expect(url).toBeDefined();
      expect(new URL(url!).protocol).toBe("https:");
    }
  });
});
