import { describe, expect, it } from "vitest";
import { pathwaySteps } from "@/data/pathway";
import { locales } from "@/lib/i18n";
import type { Locale } from "@/types";

const OFFICIAL_TITLES_FR = [
  "L’accueil et l’écoute",
  "L’orientation",
  "L’accompagnement et la P.E.C médicale et psychologique",
  "L’accompagnement et la P.E.C juridique et judiciaire",
  "L’accompagnement et la P.E.C sociale",
  "Le suivi, la réhabilitation et la réintégration",
];

describe("pathway steps", () => {
  it("are the six ordered steps of the official pathway", () => {
    expect(pathwaySteps.map((step) => step.order)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(pathwaySteps.map((step) => step.id)).toEqual(["ps-1", "ps-2", "ps-3", "ps-4", "ps-5", "ps-6"]);
    expect(pathwaySteps.map((step) => (step.title as Record<Locale, string>).fr)).toEqual(OFFICIAL_TITLES_FR);
  });

  it("contain no phone numbers", () => {
    const texts = pathwaySteps.flatMap((step) =>
      [step.title, step.description, step.helpLabel, step.helpText].flatMap((text) =>
        locales.map((locale) => (text as Record<Locale, string>)[locale]),
      ),
    );
    expect(texts.filter((text) => /0[5-7]\d{8}/.test(text))).toEqual([]);
  });
});
