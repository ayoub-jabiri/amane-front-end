import type { MapCity, Region, SupportService } from "@/types";

// PLACEHOLDER – to be verified. Contacts are taken from the design sketch and the
// public sources it cites, but the Amane team has NOT confirmed them yet.
// Keep `verified: false` until each entry is checked against its source.

export const regions: Region[] = [
  { id: "rabat-sale-kenitra", name: "الرباط - سلا - القنيطرة" },
  { id: "casablanca-settat", name: "الدار البيضاء - سطات" },
];

export const mapCities: MapCity[] = [
  { id: "rabat", name: "الرباط", x: 66, y: 33 },
  { id: "casablanca", name: "الدار البيضاء", x: 31, y: 56 },
];

export const services: SupportService[] = [
  {
    id: "svc-unfm",
    name: "كلنا معكِ — UNFM",
    type: "listening_center",
    serviceLabel: "استماع وتوجيه",
    scope: "national",
    region: "",
    city: "",
    description: "خدمة للاستماع والمساعدة والتوجيه للنساء والفتيات في وضعية صعبة.",
    action: { kind: "call", phone: "8350" },
    sourceType: "official_source",
    source: {
      label: "الاتحاد الوطني لنساء المغرب",
      reference: "km.unfm.ma",
      url: "https://km.unfm.ma",
    },
    verified: false,
  },
  {
    id: "svc-adfm-rabat",
    name: "الجمعية الديمقراطية لنساء المغرب",
    type: "ngo",
    serviceLabel: "جمعية",
    scope: "local",
    region: "rabat-sale-kenitra",
    city: "rabat",
    description: "بيانات اتصال الجمعية للاستفسار عن الدعم والخدمات المتاحة والمواعيد.",
    action: { kind: "call", phone: "0537 70 60 81" },
    sourceType: "institutional",
    source: {
      label: "قاعدة بيانات المجتمع المدني للأمم المتحدة",
      reference: "esango.un.org",
      url: "https://esango.un.org",
    },
    verified: false,
  },
  {
    id: "svc-adfm-casablanca",
    name: "الجمعية الديمقراطية لنساء المغرب",
    type: "ngo",
    serviceLabel: "جمعية",
    scope: "local",
    region: "casablanca-settat",
    city: "casablanca",
    description: "استفسري مباشرةً عن إمكانية الاستقبال ونوع المواكبة المتاح حالياً.",
    action: { kind: "call", phone: "0661 47 48 39" },
    sourceType: "institutional",
    source: {
      label: "دليل الدعم في المغرب",
      reference: "GOV.UK",
      url: "https://www.gov.uk",
    },
    verified: false,
  },
  {
    id: "svc-court-units",
    name: "خلايا التكفل بالنساء",
    type: "women_unit",
    serviceLabel: "استقبال وتوجيه",
    scope: "national",
    locationLabel: "المحاكم المختصة",
    region: "",
    city: "",
    description: "خلايا مخصصة للتكفل وفق القانون 103.13. تحققي من بيانات المحكمة المختصة بمكانكِ.",
    action: {
      kind: "link",
      url: "https://adala.justice.gov.ma",
      label: "عرض جهة الاستقبال",
    },
    sourceType: "in_law",
    source: {
      label: "بوابة عدالة · القانون 103.13",
      reference: "adala.justice.gov.ma",
      url: "https://adala.justice.gov.ma",
    },
    verified: false,
  },
];

export const serviceTypeLabels: Partial<Record<SupportService["type"], string>> = {
  listening_center: "استماع وتوجيه",
  ngo: "جمعية",
  women_unit: "خلايا التكفل",
};
