import { describe, expect, it } from "vitest";
import { localizeTextField } from "@/components/features/harassment-map/mapConfig";

const arabicLabel = ["coalesce", ["get", "name:ar"], ["get", "name"]];

describe("localizeTextField", () => {
  it("keeps the Arabic labels on Arabic pages", () => {
    expect(localizeTextField(arabicLabel, "ar")).toBe(arabicLabel);
  });

  it("uses the page language, then the Latin transliteration, then the local name", () => {
    expect(localizeTextField(arabicLabel, "fr")).toEqual([
      "coalesce",
      ["get", "name:fr"],
      ["get", "name:latin"],
      ["get", "name"],
    ]);
  });

  it("leaves labels without names (road shields) unchanged", () => {
    const shield = ["to-string", ["get", "ref"]];
    expect(localizeTextField(shield, "en")).toEqual(shield);
  });

  it("labels Darija pages in Darija, then Arabic", () => {
    expect(localizeTextField(arabicLabel, "ary")).toEqual([
      "coalesce",
      ["get", "name:ary"],
      ["get", "name:ar"],
      ["get", "name"],
    ]);
  });

  it("labels Amazigh pages in Tamazight, then Berber, French and Latin names", () => {
    expect(localizeTextField(arabicLabel, "zgh")).toEqual([
      "coalesce",
      ["get", "name:zgh"],
      ["get", "name:ber"],
      ["get", "name:fr"],
      ["get", "name:latin"],
      ["get", "name"],
    ]);
  });
});
