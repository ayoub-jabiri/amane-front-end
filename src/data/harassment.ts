import { snapToCell, CELL_LAT_SIZE, CELL_LNG_SIZE } from "@/lib/geo/snapToCell";
import type {
  GuidanceLink,
  HarassmentCategory,
  HarassmentCategoryId,
  HarassmentCity,
  HarassmentPeriod,
  HarassmentPeriodId,
  HarassmentReport,
  HarassmentReportStatus,
  ReportBand,
} from "@/types";

// DEMO DATA — synthetic reports for the prototype. They are NOT real reports and do not
// describe how common harassment is anywhere in Morocco.
//
// Privacy rules this file must keep (enforced again in lib/api/harassment.ts):
// - Positions are snapped grid-cell centres around broad public landmarks — never addresses or homes.
// - Reports carry a time of day and an ISO week only — never a date, hour or free text.
// - This file is read by the data layer only. UI components must never import it.

export const reportBands: ReportBand[] = ["3-5", "6-10", "11+"];

export const harassmentCategories: HarassmentCategory[] = [
  {
    id: "verbal",
    label: "تعليقات أو ألفاظ",
    description: "تعليقات أو ألفاظ أو صفير غير مرغوب فيه في الفضاء العام.",
  },
  {
    id: "following",
    label: "ملاحقة أو تتبّع",
    description: "تتبّع في الشارع أو وسائل النقل أو محاولة اعتراض الطريق.",
  },
  {
    id: "unwanted-contact",
    label: "لمس غير مرغوب",
    description: "اقتراب أو لمس جسدي دون موافقة.",
  },
  {
    id: "work-study",
    label: "في العمل أو الدراسة",
    description: "تحرش في مكان العمل أو الدراسة أو التدريب.",
  },
];

export const harassmentPeriods: HarassmentPeriod[] = [
  { id: "morning", label: "صباحاً" },
  { id: "afternoon", label: "بعد الظهر" },
  { id: "evening", label: "مساءً" },
  { id: "night", label: "ليلاً" },
];

/** Cities and broad public areas. `x`/`y` place the city on the schematic map (components/ui/MoroccoMap). */
export const harassmentCities: HarassmentCity[] = [
  {
    id: "casablanca",
    name: "الدار البيضاء",
    x: 41,
    y: 47,
    lat: 33.5731,
    lng: -7.5898,
    areas: [
      {
        id: "casablanca-centre",
        label: "وسط المدينة",
        lat: 33.5928,
        lng: -7.6192,
      },
      {
        id: "casablanca-station",
        label: "محيط محطة القطار الدار البيضاء المسافرين",
        lat: 33.5893,
        lng: -7.5906,
      },
      {
        id: "casablanca-maarif",
        label: "حي المعاريف",
        lat: 33.5793,
        lng: -7.6366,
      },
      {
        id: "casablanca-corniche",
        label: "الكورنيش",
        lat: 33.5947,
        lng: -7.6766,
      },
      {
        id: "casablanca-market",
        label: "محيط سوق درب السلطان",
        lat: 33.5763,
        lng: -7.6035,
      },
    ],
  },
  {
    id: "rabat",
    name: "الرباط",
    x: 60,
    y: 31,
    lat: 34.0209,
    lng: -6.8416,
    areas: [
      {
        id: "rabat-centre",
        label: "شارع محمد الخامس",
        lat: 34.0185,
        lng: -6.835,
      },
      {
        id: "rabat-agdal",
        label: "محيط محطة أكدال",
        lat: 34.0003,
        lng: -6.8566,
      },
      {
        id: "rabat-medina",
        label: "المدينة القديمة",
        lat: 34.0249,
        lng: -6.8333,
      },
      {
        id: "rabat-university",
        label: "محيط الحي الجامعي",
        lat: 33.9925,
        lng: -6.8625,
      },
    ],
  },
  {
    id: "marrakech",
    name: "مراكش",
    x: 36,
    y: 60,
    lat: 31.6295,
    lng: -7.9811,
    areas: [
      {
        id: "marrakech-square",
        label: "محيط ساحة جامع الفنا",
        lat: 31.6258,
        lng: -7.9891,
      },
      { id: "marrakech-gueliz", label: "حي جيليز", lat: 31.6367, lng: -8.0094 },
      {
        id: "marrakech-station",
        label: "محيط محطة القطار",
        lat: 31.6302,
        lng: -8.0167,
      },
    ],
  },
  {
    id: "fes",
    name: "فاس",
    x: 75,
    y: 27,
    lat: 34.0331,
    lng: -5.0003,
    areas: [
      {
        id: "fes-centre",
        label: "وسط المدينة الجديدة",
        lat: 34.0372,
        lng: -4.9998,
      },
      {
        id: "fes-station",
        label: "محيط محطة القطار",
        lat: 34.0466,
        lng: -4.9927,
      },
      { id: "fes-medina", label: "محيط باب بوجلود", lat: 34.0617, lng: -4.984 },
    ],
  },
  {
    id: "tangier",
    name: "طنجة",
    x: 74,
    y: 13,
    lat: 35.7595,
    lng: -5.834,
    areas: [
      {
        id: "tangier-socco",
        label: "محيط السوق البراني",
        lat: 35.7849,
        lng: -5.8128,
      },
      {
        id: "tangier-boulevard",
        label: "شارع باستور",
        lat: 35.7772,
        lng: -5.8104,
      },
      {
        id: "tangier-station",
        label: "محيط محطة طنجة المدينة",
        lat: 35.7724,
        lng: -5.7865,
      },
    ],
  },
  {
    id: "agadir",
    name: "أكادير",
    x: 31,
    y: 70,
    lat: 30.4278,
    lng: -9.5981,
    areas: [
      { id: "agadir-corniche", label: "الكورنيش", lat: 30.4176, lng: -9.6081 },
      {
        id: "agadir-souk",
        label: "محيط سوق الأحد",
        lat: 30.4097,
        lng: -9.5784,
      },
      { id: "agadir-centre", label: "وسط المدينة", lat: 30.422, lng: -9.5937 },
    ],
  },
  {
    id: "beni-mellal",
    name: "بني ملال",
    x: 63,
    y: 44,
    lat: 32.3373,
    lng: -6.3498,
    areas: [
      {
        id: "beni-mellal-centre",
        label: "وسط المدينة",
        lat: 32.3394,
        lng: -6.3608,
      },
      {
        id: "beni-mellal-bus",
        label: "محيط محطة الحافلات",
        lat: 32.33,
        lng: -6.355,
      },
    ],
  },
  {
    id: "meknes",
    name: "مكناس",
    x: 70,
    y: 29,
    lat: 33.8935,
    lng: -5.5473,
    areas: [
      {
        id: "meknes-centre",
        label: "حمرية - وسط المدينة",
        lat: 33.895,
        lng: -5.536,
      },
      {
        id: "meknes-square",
        label: "محيط ساحة الهديم",
        lat: 33.8935,
        lng: -5.566,
      },
    ],
  },
  {
    id: "oujda",
    name: "وجدة",
    x: 88,
    y: 25,
    lat: 34.6814,
    lng: -1.9086,
    areas: [
      { id: "oujda-centre", label: "وسط المدينة", lat: 34.682, lng: -1.907 },
      {
        id: "oujda-station",
        label: "محيط محطة القطار",
        lat: 34.6866,
        lng: -1.904,
      },
    ],
  },
  {
    id: "tetouan",
    name: "تطوان",
    x: 77,
    y: 15,
    lat: 35.5785,
    lng: -5.3684,
    areas: [
      {
        id: "tetouan-centre",
        label: "وسط المدينة",
        lat: 35.5711,
        lng: -5.3724,
      },
    ],
  },
  {
    id: "laayoune",
    name: "العيون",
    x: 17,
    y: 88,
    lat: 27.1536,
    lng: -13.2033,
    areas: [
      {
        id: "laayoune-centre",
        label: "وسط المدينة",
        lat: 27.153,
        lng: -13.201,
      },
    ],
  },
];

interface SeedCell {
  area: string;
  /** Neighbouring grid cells around the landmark, in cell units. */
  row?: number;
  col?: number;
  published: number;
  pending?: number;
  hidden?: number;
  /** Repetition sets the frequency: reports cycle through these lists. */
  categories: HarassmentCategoryId[];
  periods: HarassmentPeriodId[];
}

const seedCells: SeedCell[] = [
  {
    area: "casablanca-centre",
    published: 14,
    pending: 2,
    categories: ["verbal", "verbal", "following", "unwanted-contact"],
    periods: ["evening", "afternoon", "evening", "night"],
  },
  {
    area: "casablanca-centre",
    row: 1,
    col: 2,
    published: 5,
    categories: ["verbal", "following"],
    periods: ["afternoon", "evening"],
  },
  {
    area: "casablanca-station",
    published: 9,
    pending: 1,
    categories: ["following", "verbal", "unwanted-contact"],
    periods: ["morning", "evening", "morning"],
  },
  {
    area: "casablanca-maarif",
    published: 4,
    categories: ["verbal", "work-study"],
    periods: ["afternoon", "evening"],
  },
  {
    area: "casablanca-corniche",
    published: 7,
    hidden: 2,
    categories: ["verbal", "verbal", "following"],
    periods: ["evening", "night"],
  },
  {
    area: "casablanca-market",
    published: 2,
    pending: 3,
    categories: ["unwanted-contact"],
    periods: ["morning"],
  },
  {
    area: "rabat-centre",
    published: 8,
    categories: ["verbal", "following", "verbal"],
    periods: ["afternoon", "evening", "afternoon"],
  },
  {
    area: "rabat-agdal",
    published: 4,
    pending: 1,
    categories: ["following", "verbal"],
    periods: ["morning", "evening"],
  },
  {
    area: "rabat-medina",
    published: 3,
    categories: ["unwanted-contact", "verbal"],
    periods: ["afternoon"],
  },
  {
    area: "rabat-university",
    published: 6,
    categories: ["work-study", "verbal", "work-study"],
    periods: ["morning", "afternoon"],
  },
  {
    area: "marrakech-square",
    published: 12,
    categories: ["verbal", "unwanted-contact", "following", "verbal"],
    periods: ["evening", "night", "afternoon"],
  },
  {
    area: "marrakech-gueliz",
    published: 5,
    categories: ["verbal", "following"],
    periods: ["evening", "afternoon"],
  },
  {
    area: "marrakech-station",
    published: 1,
    pending: 2,
    categories: ["following"],
    periods: ["night"],
  },
  {
    area: "fes-centre",
    published: 6,
    categories: ["verbal", "following", "verbal"],
    periods: ["afternoon", "evening"],
  },
  {
    area: "fes-station",
    published: 3,
    categories: ["following"],
    periods: ["morning", "evening"],
  },
  {
    area: "fes-medina",
    published: 4,
    hidden: 1,
    categories: ["unwanted-contact", "verbal"],
    periods: ["afternoon"],
  },
  {
    area: "tangier-socco",
    published: 7,
    categories: ["verbal", "unwanted-contact", "verbal"],
    periods: ["evening", "afternoon"],
  },
  {
    area: "tangier-boulevard",
    published: 4,
    categories: ["verbal", "following"],
    periods: ["night", "evening"],
  },
  {
    area: "tangier-station",
    published: 2,
    categories: ["following"],
    periods: ["morning"],
  },
  {
    area: "agadir-corniche",
    published: 5,
    categories: ["verbal", "following"],
    periods: ["evening", "night"],
  },
  {
    area: "agadir-souk",
    published: 3,
    pending: 1,
    categories: ["unwanted-contact", "verbal"],
    periods: ["morning", "afternoon"],
  },
  {
    area: "agadir-centre",
    published: 2,
    categories: ["verbal"],
    periods: ["afternoon"],
  },
  {
    area: "beni-mellal-centre",
    published: 4,
    categories: ["verbal", "following"],
    periods: ["afternoon", "evening"],
  },
  {
    area: "beni-mellal-bus",
    published: 3,
    categories: ["following", "verbal"],
    periods: ["morning"],
  },
  {
    area: "meknes-centre",
    published: 3,
    categories: ["verbal", "work-study"],
    periods: ["afternoon"],
  },
  {
    area: "meknes-square",
    published: 1,
    categories: ["verbal"],
    periods: ["evening"],
  },
  {
    area: "oujda-centre",
    published: 4,
    categories: ["verbal", "following"],
    periods: ["evening", "afternoon"],
  },
  {
    area: "oujda-station",
    pending: 2,
    published: 0,
    categories: ["following"],
    periods: ["morning"],
  },
  {
    area: "tetouan-centre",
    published: 3,
    categories: ["verbal", "following"],
    periods: ["evening"],
  },
  {
    area: "laayoune-centre",
    published: 2,
    categories: ["verbal"],
    periods: ["afternoon"],
  },
];

const areaIndex = new Map(
  harassmentCities.flatMap((city) =>
    city.areas.map((area) => [area.id, { area, city }] as const),
  ),
);

/** Synthetic ISO weeks spread over a few months — no day or time is ever stored. */
const isoWeek = (n: number) =>
  `2026-W${String(20 + (n % 24)).padStart(2, "0")}`;

function expandSeed(): HarassmentReport[] {
  const reports: HarassmentReport[] = [];
  let n = 0;
  for (const seed of seedCells) {
    const entry = areaIndex.get(seed.area);
    if (!entry) continue;
    const position = snapToCell(
      entry.area.lat + (seed.row ?? 0) * CELL_LAT_SIZE,
      entry.area.lng + (seed.col ?? 0) * CELL_LNG_SIZE,
    );
    const statuses: HarassmentReportStatus[] = [
      ...Array<HarassmentReportStatus>(seed.published).fill("published"),
      ...Array<HarassmentReportStatus>(seed.pending ?? 0).fill("pending"),
      ...Array<HarassmentReportStatus>(seed.hidden ?? 0).fill("hidden"),
    ];
    statuses.forEach((status, i) => {
      reports.push({
        id: `seed-${++n}`,
        cellId: position.cellId,
        lat: position.lat,
        lng: position.lng,
        category: seed.categories[i % seed.categories.length],
        period: seed.periods[i % seed.periods.length],
        createdWeek: isoWeek(n),
        status,
      });
    });
  }
  return reports;
}

export const seedHarassmentReports: HarassmentReport[] = expandSeed();

/** Guidance shown next to the map and after a report. */
export const harassmentGuidanceLinks: GuidanceLink[] = [
  {
    id: "understand",
    href: "/violence/harassment",
    title: "فهم التحرش",
    description: "علامات وأمثلة تساعدكِ على تسمية ما حدث.",
  },
  {
    id: "rights",
    href: "/rights/harassment",
    title: "حقوقي أمام التحرش",
    description: "ما يقوله القانون 103.13 بلغة مبسّطة.",
  },
  {
    id: "pathway",
    href: "/pathway",
    title: "مسار التبليغ والدعم",
    description: "خطوات ممكنة للاستماع والتبليغ الرسمي، بالوتيرة التي تناسبكِ.",
  },
  {
    id: "services",
    href: "/services",
    title: "خدمات دعم موثّقة",
    description: "جهات استماع ومواكبة يمكنكِ التواصل معها.",
  },
];
