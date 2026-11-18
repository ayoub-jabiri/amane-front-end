import type { MapCity, Region, ServiceType, SupportService } from "@/types";
import type { Localized, Translatable } from "@/lib/i18n";

// PLACEHOLDER – to be verified. Contacts are taken from the design sketch and the
// public sources it cites, but the Amane team has NOT confirmed them yet.
// Keep `verified: false` until each entry is checked against its source.

export const regions: Translatable<Region>[] = [
  {
    id: "rabat-sale-kenitra",
    name: {
      ar: "الرباط - سلا - القنيطرة",
      en: "Rabat-Salé-Kénitra",
      fr: "Rabat-Salé-Kénitra",
    },
  },
  {
    id: "casablanca-settat",
    name: {
      ar: "الدار البيضاء - سطات",
      en: "Casablanca-Settat",
      fr: "Casablanca-Settat",
    },
  },
];

export const mapCities: Translatable<MapCity>[] = [
  {
    id: "rabat",
    name: { ar: "الرباط", en: "Rabat", fr: "Rabat" },
    x: 66,
    y: 33,
  },
  {
    id: "casablanca",
    name: { ar: "الدار البيضاء", en: "Casablanca", fr: "Casablanca" },
    x: 31,
    y: 56,
  },
];

export const services: Translatable<SupportService>[] = [
  {
    id: "svc-unfm",
    name: {
      ar: "كلنا معكِ — UNFM",
      en: "Kolna Maak — UNFM",
      fr: "Kolna Maak — UNFM",
    },
    type: "listening_center",
    serviceLabel: {
      ar: "استماع وتوجيه",
      en: "Listening & guidance",
      fr: "Écoute et orientation",
    },
    scope: "national",
    region: "",
    city: "",
    description: {
      ar: "خدمة للاستماع والمساعدة والتوجيه للنساء والفتيات في وضعية صعبة.",
      en: "A service offering listening, help and guidance to women and girls in difficult situations.",
      fr: "Un service d'écoute, d'aide et d'orientation pour les femmes et les filles en situation difficile.",
    },
    action: { kind: "call", phone: "8350" },
    sourceType: "official_source",
    source: {
      label: {
        ar: "الاتحاد الوطني لنساء المغرب",
        en: "National Union of Moroccan Women (UNFM)",
        fr: "Union Nationale des Femmes du Maroc (UNFM)",
      },
      reference: "km.unfm.ma",
      url: "https://km.unfm.ma",
    },
    verified: false,
  },
  {
    id: "svc-adfm-rabat",
    name: {
      ar: "الجمعية الديمقراطية لنساء المغرب",
      en: "Association Démocratique des Femmes du Maroc (ADFM)",
      fr: "Association Démocratique des Femmes du Maroc (ADFM)",
    },
    type: "ngo",
    serviceLabel: { ar: "جمعية", en: "Association", fr: "Association" },
    scope: "local",
    region: "rabat-sale-kenitra",
    city: "rabat",
    description: {
      ar: "بيانات اتصال الجمعية للاستفسار عن الدعم والخدمات المتاحة والمواعيد.",
      en: "The association's contact details, to ask about support, available services and appointments.",
      fr: "Coordonnées de l'association pour vous renseigner sur le soutien, les services disponibles et les rendez-vous.",
    },
    action: { kind: "call", phone: "0537 70 60 81" },
    sourceType: "institutional",
    source: {
      label: {
        ar: "قاعدة بيانات المجتمع المدني للأمم المتحدة",
        en: "United Nations civil society database",
        fr: "Base de données de la société civile des Nations Unies",
      },
      reference: "esango.un.org",
      url: "https://esango.un.org",
    },
    verified: false,
  },
  {
    id: "svc-adfm-casablanca",
    name: {
      ar: "الجمعية الديمقراطية لنساء المغرب",
      en: "Association Démocratique des Femmes du Maroc (ADFM)",
      fr: "Association Démocratique des Femmes du Maroc (ADFM)",
    },
    type: "ngo",
    serviceLabel: { ar: "جمعية", en: "Association", fr: "Association" },
    scope: "local",
    region: "casablanca-settat",
    city: "casablanca",
    description: {
      ar: "استفسري مباشرةً عن إمكانية الاستقبال ونوع المواكبة المتاح حالياً.",
      en: "Ask them directly whether they can see you and what kind of support is currently available.",
      fr: "Renseignez-vous directement sur les possibilités d'accueil et le type d'accompagnement actuellement disponible.",
    },
    action: { kind: "call", phone: "0661 47 48 39" },
    sourceType: "institutional",
    source: {
      label: {
        ar: "دليل الدعم في المغرب",
        en: "Guide to support in Morocco",
        fr: "Guide du soutien au Maroc",
      },
      reference: "GOV.UK",
      url: "https://www.gov.uk",
    },
    verified: false,
  },
  {
    id: "svc-court-units",
    name: {
      ar: "خلايا التكفل بالنساء",
      en: "Women's support units",
      fr: "Cellules de prise en charge des femmes",
    },
    type: "women_unit",
    serviceLabel: {
      ar: "استقبال وتوجيه",
      en: "Reception & guidance",
      fr: "Accueil et orientation",
    },
    scope: "national",
    locationLabel: {
      ar: "المحاكم المختصة",
      en: "Competent courts",
      fr: "Tribunaux compétents",
    },
    region: "",
    city: "",
    description: {
      ar: "خلايا مخصصة للتكفل وفق القانون 103.13. تحققي من بيانات المحكمة المختصة بمكانكِ.",
      en: "Units dedicated to supporting women under Law 103.13. Check the details of the court that covers your area.",
      fr: "Cellules dédiées à la prise en charge selon la loi 103.13. Vérifiez les coordonnées du tribunal compétent pour votre lieu de résidence.",
    },
    action: {
      kind: "link",
      url: "https://adala.justice.gov.ma",
      label: {
        ar: "عرض جهة الاستقبال",
        en: "View reception point",
        fr: "Voir le lieu d'accueil",
      },
    },
    sourceType: "in_law",
    source: {
      label: {
        ar: "بوابة عدالة · القانون 103.13",
        en: "Adala portal · Law 103.13",
        fr: "Portail Adala · Loi 103.13",
      },
      reference: "adala.justice.gov.ma",
      url: "https://adala.justice.gov.ma",
    },
    verified: false,
  },
];

export const serviceTypeLabels: Partial<Record<ServiceType, Localized>> = {
  listening_center: {
    ar: "استماع وتوجيه",
    en: "Listening & guidance",
    fr: "Écoute et orientation",
  },
  ngo: { ar: "جمعية", en: "Association", fr: "Association" },
  women_unit: {
    ar: "خلايا التكفل",
    en: "Support units",
    fr: "Cellules de prise en charge",
  },
};
