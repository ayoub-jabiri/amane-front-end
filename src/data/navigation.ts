import type { NavItem } from "@/types";
import type { Translatable } from "@/lib/i18n";

export const mainNav: Translatable<NavItem>[] = [
  { href: "/", label: { ar: "الرئيسية", en: "Home", fr: "Accueil" } },
  {
    href: "/map",
    label: {
      ar: "خريطة التحرش",
      en: "Harassment map",
      fr: "Carte du harcèlement",
    },
  },
  {
    href: "/violence",
    label: {
      ar: "أشكال العنف",
      en: "Forms of violence",
      fr: "Formes de violence",
    },
  },
  {
    href: "/rights",
    label: { ar: "حقوقي", en: "My rights", fr: "Mes droits" },
  },
  {
    href: "/pathway",
    label: {
      ar: "مسار الدعم",
      en: "Support pathway",
      fr: "Parcours de soutien",
    },
  },
  {
    href: "/services",
    label: { ar: "الخدمات", en: "Services", fr: "Services" },
  },
  {
    href: "/chat",
    label: { ar: "اسألي أمان", en: "Ask Amane", fr: "Demandez à Amane" },
  },
];

export interface EntryTile {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  href: string;
}

export const homeEntryTiles: Translatable<EntryTile>[] = [
  {
    id: "understand",
    eyebrow: { ar: "01 / افهمي", en: "01 / Understand", fr: "01 / Comprendre" },
    title: {
      ar: "فهم العنف",
      en: "Understanding violence",
      fr: "Comprendre la violence",
    },
    description: {
      ar: "تعرّفي على أشكال العنف والعلامات التي تستحق الانتباه.",
      en: "Learn about the forms of violence and the signs worth paying attention to.",
      fr: "Découvrez les formes de violence et les signes qui méritent votre attention.",
    },
    href: "/violence",
  },
  {
    id: "know",
    eyebrow: { ar: "02 / اعرفي", en: "02 / Know", fr: "02 / Savoir" },
    title: {
      ar: "حقوقي في المغرب",
      en: "My rights in Morocco",
      fr: "Mes droits au Maroc",
    },
    description: {
      ar: "معلومة قانونية مبسطة، مع مصدر رسمي للرجوع إليه.",
      en: "Simple legal information, with an official source you can refer to.",
      fr: "Une information juridique simplifiée, avec une source officielle à consulter.",
    },
    href: "/rights",
  },
  {
    id: "choose",
    eyebrow: { ar: "03 / اختاري", en: "03 / Choose", fr: "03 / Choisir" },
    title: {
      ar: "مسار الدعم",
      en: "Support pathway",
      fr: "Parcours de soutien",
    },
    description: {
      ar: "خيارات الاستماع والمواكبة، وما يمكن أن تحتاجيه.",
      en: "Options for listening and support, and what you might need.",
      fr: "Les options d'écoute et d'accompagnement, et ce dont vous pourriez avoir besoin.",
    },
    href: "/pathway",
  },
  {
    id: "connect",
    eyebrow: { ar: "04 / تواصلي", en: "04 / Connect", fr: "04 / Contacter" },
    title: {
      ar: "إيجاد خدمة قريبة",
      en: "Find a service near you",
      fr: "Trouver un service proche",
    },
    description: {
      ar: "ابحثي حسب الجهة والمدينة ونوع الدعم المناسب لكِ.",
      en: "Search by region, city and the type of support that suits you.",
      fr: "Recherchez par région, ville et type de soutien adapté à vos besoins.",
    },
    href: "/services",
  },
];
