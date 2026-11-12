import type {
  GuidanceLink,
  HarassmentCategory,
  HarassmentCategoryId,
  HarassmentPeriod,
  HarassmentPeriodId,
  HarassmentRegion,
  ReportBand,
} from "@/types";

// DEMO DATA — replace with privacy-preserving API aggregates later.
// These figures are invented for the prototype. They are NOT real reports and do
// not describe how common harassment is anywhere in Morocco.
//
// Privacy rules this file must keep (enforced again in lib/api/harassment.ts):
// - Store report BANDS only (5-9 / 10-19 / 20+), never raw counts.
// - Any cell below the minimum (5 reports) is simply absent — never stored as "1-4".
// - Regions only: no cities, streets, neighbourhoods, coordinates or timestamps.

export const MIN_REPORTS_TO_DISPLAY = 5;

export const reportBands: ReportBand[] = ["5-9", "10-19", "20+"];

export const harassmentCategories: HarassmentCategory[] = [
  { id: "verbal", label: "تعليقات أو ألفاظ", description: "تعليقات أو ألفاظ أو صفير غير مرغوب فيه في الفضاء العام." },
  { id: "following", label: "ملاحقة أو تتبّع", description: "تتبّع في الشارع أو وسائل النقل أو محاولة اعتراض الطريق." },
  { id: "unwanted-contact", label: "لمس غير مرغوب", description: "اقتراب أو لمس جسدي دون موافقة." },
  { id: "work-study", label: "في العمل أو الدراسة", description: "تحرش في مكان العمل أو الدراسة أو التدريب." },
];

export const harassmentPeriods: HarassmentPeriod[] = [
  { id: "last-3-months", label: "آخر 3 أشهر" },
  { id: "last-12-months", label: "آخر 12 شهراً" },
];

/** Schematic positions inside the shared Morocco map box (see components/ui/MoroccoMap). */
export const harassmentRegions: HarassmentRegion[] = [
  { id: "tanger-tetouan-al-hoceima", name: "طنجة - تطوان - الحسيمة", x: 74, y: 13, lat: 35.7595, lng: -5.834 },
  { id: "oriental", name: "الشرق", x: 88, y: 25, lat: 34.6814, lng: -1.9086 },
  { id: "fes-meknes", name: "فاس - مكناس", x: 75, y: 27, lat: 34.0331, lng: -5.0003 },
  { id: "rabat-sale-kenitra", name: "الرباط - سلا - القنيطرة", x: 60, y: 31, lat: 34.0209, lng: -6.8416 },
  { id: "beni-mellal-khenifra", name: "بني ملال - خنيفرة", x: 63, y: 44, lat: 32.3373, lng: -6.3498 },
  { id: "casablanca-settat", name: "الدار البيضاء - سطات", x: 41, y: 47, lat: 33.5731, lng: -7.5898 },
  { id: "marrakech-safi", name: "مراكش - آسفي", x: 36, y: 60, lat: 31.6295, lng: -7.9811 },
  { id: "draa-tafilalet", name: "درعة - تافيلالت", x: 58, y: 54, lat: 31.9314, lng: -4.4244 },
  { id: "souss-massa", name: "سوس - ماسة", x: 31, y: 70, lat: 30.4278, lng: -9.5981 },
  { id: "guelmim-oued-noun", name: "كلميم - واد نون", x: 23, y: 80, lat: 28.987, lng: -10.0574 },
  { id: "laayoune-sakia-el-hamra", name: "العيون - الساقية الحمراء", x: 17, y: 88, lat: 27.1536, lng: -13.2033 },
  { id: "dakhla-oued-ed-dahab", name: "الداخلة - وادي الذهب", x: 12, y: 93, lat: 23.6848, lng: -15.958 },
];

type CellKey = `${HarassmentCategoryId | "all"}:${HarassmentPeriodId | "all"}`;

/** Pre-aggregated bands per region and filter combination. Missing cell = suppressed. */
export const harassmentAggregates: Record<string, Partial<Record<CellKey, ReportBand>>> = {
  "casablanca-settat": {
    "all:all": "20+",
    "all:last-12-months": "20+",
    "all:last-3-months": "10-19",
    "verbal:all": "20+",
    "verbal:last-12-months": "10-19",
    "verbal:last-3-months": "5-9",
    "following:all": "10-19",
    "following:last-12-months": "5-9",
    "unwanted-contact:all": "5-9",
    "work-study:all": "5-9",
  },
  "rabat-sale-kenitra": {
    "all:all": "20+",
    "all:last-12-months": "10-19",
    "all:last-3-months": "5-9",
    "verbal:all": "10-19",
    "verbal:last-12-months": "5-9",
    "following:all": "5-9",
    "work-study:all": "5-9",
  },
  "marrakech-safi": {
    "all:all": "10-19",
    "all:last-12-months": "10-19",
    "all:last-3-months": "5-9",
    "verbal:all": "10-19",
    "verbal:last-12-months": "5-9",
    "unwanted-contact:all": "5-9",
  },
  "fes-meknes": {
    "all:all": "10-19",
    "all:last-12-months": "5-9",
    "verbal:all": "5-9",
    "following:all": "5-9",
  },
  "tanger-tetouan-al-hoceima": {
    "all:all": "10-19",
    "all:last-12-months": "5-9",
    "verbal:all": "5-9",
    "work-study:all": "5-9",
  },
  "souss-massa": {
    "all:all": "5-9",
    "verbal:all": "5-9",
  },
  oriental: {
    "all:all": "5-9",
  },
};

/** Guidance shown next to the map and after a simulated report. */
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
