export type Locale = "ar" | "ary" | "fr";

/** A multi-line hero title; `highlight` is rendered in the accent color wherever it appears. */
export interface Headline {
  lines: string[];
  highlight?: string;
}

export interface LegalSource {
  label: string;
  reference: string;
  url?: string;
}

export interface ViolenceType {
  id: string;
  slug: string;
  order: number;
  /** Short filter/eyebrow label, e.g. "رقمي". */
  category: string;
  title: string;
  summary: string;
  headline: Headline;
  lead: string;
  readingMinutes: number;
  definition: string;
  warningSignsIntro: string;
  warningSigns: string[];
  example: string;
  whatToDoIntro: string;
  whatToDo: string[];
  reminder: string;
  source: LegalSource;
  /** ISO date. Undefined means the content is still awaiting expert review. */
  lastReviewedAt?: string;
}

export interface RightTopic {
  id: string;
  slug: string;
  order: number;
  category: string;
  title: string;
  summary: string;
  body: string[];
  steps?: string[];
  source: LegalSource;
  lastReviewedAt?: string;
}

export interface PathwayStep {
  id: string;
  order: number;
  title: string;
  description: string;
  helpLabel: string;
  helpText: string;
}

export type ServiceType =
  | "listening_center"
  | "police"
  | "gendarmerie"
  | "prosecutor"
  | "women_unit"
  | "ngo"
  | "hospital";

/** How the listing was sourced (shown as a badge). This is not an Amane verification. */
export type ServiceSourceType = "official_source" | "institutional" | "in_law";

export type ServiceAction =
  | { kind: "call"; phone: string }
  | { kind: "link"; url: string; label: string };

export interface SupportService {
  id: string;
  name: string;
  type: ServiceType;
  /** Human label for the kind of help, e.g. "استماع وتوجيه". */
  serviceLabel: string;
  scope: "national" | "local";
  /** Overrides the default location line ("وطني" or the city name). */
  locationLabel?: string;
  /** Region/city ids; empty for national services. */
  region: string;
  city: string;
  description: string;
  action: ServiceAction;
  address?: string;
  latitude?: number;
  longitude?: number;
  sourceType: ServiceSourceType;
  source: LegalSource;
  /** True only once the Amane team has confirmed the contact details. */
  verified: boolean;
  verifiedAt?: string;
}

export interface Region {
  id: string;
  name: string;
}

export interface MapCity {
  id: string;
  name: string;
  /** Position inside the schematic map, in % of width/height. */
  x: number;
  y: number;
}

export interface Stat {
  id: string;
  label: string;
  value: number;
  suffix?: string;
}

export interface ChatAction {
  href: string;
  label: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  /** Optional sub-label shown after the author, e.g. "مساعدة معلوماتية". */
  label?: string;
  content: string;
  sources?: LegalSource[];
  serviceIds?: string[];
  /** Internal suggested next steps (e.g. the harassment map). */
  actions?: ChatAction[];
}

export interface ChatSession {
  intro: ChatMessage[];
  suggestedQuestions: string[];
}

export interface NavItem {
  href: string;
  label: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

/* ---------------------------------------------------------------------------
 * Anonymous harassment map — aggregated, privacy-preserving data only.
 * No type here may carry coordinates, identities, narratives or timestamps.
 * ------------------------------------------------------------------------- */

/** Coarse report band. Areas below the minimum band are never returned. */
export type ReportBand = "5-9" | "10-19" | "20+";

export type HarassmentCategoryId = "verbal" | "following" | "unwanted-contact" | "work-study";
export type HarassmentPeriodId = "last-3-months" | "last-12-months";

export interface HarassmentCategory {
  id: HarassmentCategoryId;
  label: string;
  description: string;
}

export interface HarassmentPeriod {
  id: HarassmentPeriodId;
  label: string;
}

export interface HarassmentFilters {
  category: HarassmentCategoryId | "all";
  period: HarassmentPeriodId | "all";
}

/** A broad region (never a street or neighbourhood) placed on the schematic map. */
export interface HarassmentRegion {
  id: string;
  name: string;
  /** Schematic position in % of the map box — not a geographic coordinate. */
  x: number;
  y: number;
  /** Approximate region centre (the regional capital) — never a report location. */
  lat: number;
  lng: number;
}

/** One region's aggregate for the requested filters. */
export interface AggregatedHarassmentArea {
  regionId: string;
  name: string;
  x: number;
  y: number;
  lat: number;
  lng: number;
  band: ReportBand;
  /** Category bands for the same period; suppressed categories are omitted. */
  categories: { id: HarassmentCategoryId; band: ReportBand }[];
}

export interface HarassmentSummary {
  regionsRepresented: number;
  bands: ReportBand[];
  categoriesCovered: number;
  minimumReports: number;
}

export interface GuidanceLink {
  id: string;
  href: string;
  title: string;
  description: string;
}

/** Everything the anonymous form may collect. Nothing else is accepted. */
export interface AnonymousHarassmentReportInput {
  regionId: string;
  categoryId: HarassmentCategoryId;
  periodId?: HarassmentPeriodId;
  consent: boolean;
}

export interface AnonymousHarassmentReportResult {
  status: "simulated";
}
