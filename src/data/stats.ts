import type { Translatable } from "@/lib/i18n";
import type { Stat } from "@/types";

/** Describes the guide's content, not the prevalence of violence. */
export const stats: Translatable<Stat>[] = [
  {
    id: "violence-forms",
    label: {
      ar: "أشكال للعنف",
      en: "forms of violence",
      fr: "formes de violence",
    },
    value: 4,
  },
  {
    id: "legal-topics",
    label: {
      ar: "مواضيع قانونية",
      en: "legal topics",
      fr: "thèmes juridiques",
    },
    value: 6,
  },
  {
    id: "service-models",
    label: {
      ar: "نماذج لخدمات الدعم",
      en: "types of support services",
      fr: "types de services d’aide",
    },
    value: 4,
  },
  {
    id: "regions",
    label: { ar: "جهة مغربية", en: "Moroccan regions", fr: "régions du Maroc" },
    value: 12,
  },
];
