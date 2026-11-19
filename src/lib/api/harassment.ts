import {
  harassmentCategories,
  harassmentCities,
  harassmentGuidanceLinks,
  harassmentPeriods,
  reportBands,
  seedHarassmentReports,
} from "@/data/harassment";
import { ApiError, apiRequest } from "@/lib/api/client";
import {
  MIN_PUBLISH_REPORTS,
  REPORT_RATE_LIMIT,
  REPORT_RATE_WINDOW_MS,
  USE_API,
} from "@/lib/constants";
import { isInsideMorocco } from "@/lib/geo/morocco";
import { snapToCell } from "@/lib/geo/snapToCell";
import { defaultLocale, localize } from "@/lib/i18n";
import type {
  FlagCellResult,
  GuidanceLink,
  HarassmentCategory,
  HarassmentCategoryId,
  HarassmentCell,
  HarassmentCity,
  HarassmentCityArea,
  HarassmentFilters,
  HarassmentPeriod,
  HarassmentPeriodId,
  HarassmentReport,
  HarassmentReportInput,
  HarassmentReportResult,
  HarassmentSummary,
  Locale,
  MapBounds,
  ReportBand,
} from "@/types";

/*
 * Client-safe data layer for the anonymous street-level harassment map.
 * Static synthetic data unless NEXT_PUBLIC_USE_API is "true"; then the browser calls the same-origin
 * proxy (src/app/api/backend), which reads the Himaya API (server-rendered pages use lib/server/cells.ts):
 *   GET  /harassment/cells?south=&west=&north=&east=&category=&period=  -> HarassmentCell[]
 *   POST /harassment/reports                                           -> HarassmentReportResult (429 = rate limited)
 *   POST /harassment/cells/{cellId}/flag                               -> FlagCellResult
 *
 * The backend re-snaps every position, only cells with MIN_PUBLISH_REPORTS reports are returned,
 * and never any report, count, exact position or timestamp.
 */

const SIMULATED_LATENCY_MS = 250;
/** Landmark labels are only attached to cells within ~600 m of the landmark. */
const LABEL_RADIUS_DEG = 0.006;
const MAX_TOP_CATEGORIES = 3;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const ALL_FILTERS: HarassmentFilters = {
  category: "all",
  period: "all",
};

export class InvalidReportError extends Error {}
export class RateLimitedError extends Error {}

// In-memory only (never storage): reports submitted in this tab stay pending, and
// flags and the rate-limit window disappear on reload.
let sessionReports: HarassmentReport[] = [];
let submissionTimes: number[] = [];
let flaggedCells = new Set<string>();

/** Test helper: forget everything submitted in this session. */
export function resetHarassmentSession() {
  sessionReports = [];
  submissionTimes = [];
  flaggedCells = new Set();
}

export function bandFor(count: number): ReportBand | null {
  if (count < MIN_PUBLISH_REPORTS) return null;
  if (count <= 5) return "3-5";
  if (count <= 10) return "6-10";
  return "11+";
}

function rankBy<T extends string>(values: T[], order: readonly T[]): T[] {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.keys()].sort(
    (a, b) =>
      counts.get(b)! - counts.get(a)! || order.indexOf(a) - order.indexOf(b),
  );
}

export const citiesFor = (locale: Locale) =>
  localize<HarassmentCity[]>(harassmentCities, locale);

export function locate(cities: readonly HarassmentCity[], lat: number, lng: number) {
  let city = cities[0];
  let cityDistance = Infinity;
  let label: string | undefined;
  let labelDistance = LABEL_RADIUS_DEG;
  for (const candidate of cities) {
    const distance = Math.hypot(candidate.lat - lat, candidate.lng - lng);
    if (distance < cityDistance) {
      city = candidate;
      cityDistance = distance;
    }
    for (const area of candidate.areas) {
      const d = Math.hypot(area.lat - lat, area.lng - lng);
      if (d <= labelDistance) {
        label = area.label;
        labelDistance = d;
      }
    }
  }
  return { cityId: city.id, label };
}

const inBounds = (cell: HarassmentCell, bounds: MapBounds) =>
  cell.centerLat >= bounds.south &&
  cell.centerLat <= bounds.north &&
  cell.centerLng >= bounds.west &&
  cell.centerLng <= bounds.east;

const categoryOrder = localize<HarassmentCategory[]>(
  harassmentCategories,
  defaultLocale,
).map((category) => category.id);
const periodOrder = localize<HarassmentPeriod[]>(
  harassmentPeriods,
  defaultLocale,
).map((period) => period.id);

/**
 * Pure aggregation: published reports only, filtered, grouped per cell, and suppressed below
 * MIN_PUBLISH_REPORTS. Pending and hidden reports never influence the output.
 * Landmark labels are in `locale`.
 */
export function selectCells(
  reports: readonly HarassmentReport[],
  filters: HarassmentFilters = ALL_FILTERS,
  bounds?: MapBounds | null,
  locale: Locale = defaultLocale,
): HarassmentCell[] {
  const cities = citiesFor(locale);
  const groups = new Map<string, HarassmentReport[]>();
  for (const report of reports) {
    if (report.status !== "published") continue;
    if (filters.category !== "all" && report.category !== filters.category)
      continue;
    if (filters.period !== "all" && report.period !== filters.period) continue;
    groups.set(report.cellId, [...(groups.get(report.cellId) ?? []), report]);
  }

  const cells: HarassmentCell[] = [];
  for (const [cellId, members] of groups) {
    const band = bandFor(members.length);
    if (!band) continue;
    const { lat, lng } = members[0];
    const cell: HarassmentCell = {
      cellId,
      centerLat: lat,
      centerLng: lng,
      band,
      topCategories: rankBy<HarassmentCategoryId>(
        members.map((report) => report.category),
        categoryOrder,
      ).slice(0, MAX_TOP_CATEGORIES),
      periods: rankBy<HarassmentPeriodId>(
        members.map((report) => report.period),
        periodOrder,
      ),
      ...locate(cities, lat, lng),
    };
    if (!bounds || inBounds(cell, bounds)) cells.push(cell);
  }
  return cells;
}

export async function getCells(
  bounds: MapBounds | null = null,
  filters: HarassmentFilters = ALL_FILTERS,
  {
    simulateLatency = false,
    locale = defaultLocale,
  }: { simulateLatency?: boolean; locale?: Locale } = {},
): Promise<HarassmentCell[]> {
  if (USE_API) {
    const params = new URLSearchParams();
    if (bounds)
      for (const [key, value] of Object.entries(bounds))
        params.set(key, value.toFixed(4));
    if (filters.category !== "all") params.set("category", filters.category);
    if (filters.period !== "all") params.set("period", filters.period);
    return apiRequest<HarassmentCell[]>(`/harassment/cells?${params}`, locale);
  }
  if (simulateLatency) await wait(SIMULATED_LATENCY_MS);
  return selectCells(
    [...seedHarassmentReports, ...sessionReports],
    filters,
    bounds,
    locale,
  );
}

/** City roll-up for the schematic map: one marker per city with at least one published cell. */
export function groupCellsByCity(
  cells: readonly HarassmentCell[],
  locale: Locale = defaultLocale,
): HarassmentCityArea[] {
  const byCity = new Map<string, HarassmentCell[]>();
  for (const cell of cells)
    byCity.set(cell.cityId, [...(byCity.get(cell.cityId) ?? []), cell]);

  return citiesFor(locale).flatMap((city) => {
    const members = byCity.get(city.id);
    if (!members) return [];
    const band = members.reduce<ReportBand>(
      (max, cell) =>
        reportBands.indexOf(cell.band) > reportBands.indexOf(max)
          ? cell.band
          : max,
      reportBands[0],
    );
    return [
      {
        cityId: city.id,
        name: city.name,
        x: city.x,
        y: city.y,
        band,
        cellCount: members.length,
      },
    ];
  });
}

export async function getCityAreas(
  locale: Locale = defaultLocale,
): Promise<HarassmentCityArea[]> {
  return groupCellsByCity(await getCells(null, ALL_FILTERS, { locale }), locale);
}

export async function getHarassmentCategories(
  locale: Locale,
): Promise<HarassmentCategory[]> {
  return localize<HarassmentCategory[]>(harassmentCategories, locale);
}

export async function getHarassmentPeriods(
  locale: Locale,
): Promise<HarassmentPeriod[]> {
  return localize<HarassmentPeriod[]>(harassmentPeriods, locale);
}

export async function getReportBands(): Promise<ReportBand[]> {
  return reportBands;
}

/** Cities and broad public areas for the no-map position picker. */
export async function getHarassmentCities(
  locale: Locale,
): Promise<HarassmentCity[]> {
  return citiesFor(locale);
}

export async function getHarassmentGuidanceLinks(
  locale: Locale,
): Promise<GuidanceLink[]> {
  return localize<GuidanceLink[]>(harassmentGuidanceLinks, locale);
}

export async function getHarassmentSummary(
  /** Pass the areas already loaded for the page to avoid loading them twice. */
  areas?: readonly HarassmentCityArea[],
): Promise<HarassmentSummary> {
  return {
    citiesRepresented: (areas ?? (await getCityAreas())).length,
    bands: reportBands,
    categoriesCovered: harassmentCategories.length,
    minimumReports: MIN_PUBLISH_REPORTS,
  };
}

function validate(input: HarassmentReportInput) {
  if (input.consent !== true) throw new InvalidReportError("consent-required");
  const { lat, lng } = input.position ?? { lat: NaN, lng: NaN };
  if (!isInsideMorocco(lat, lng)) throw new InvalidReportError("position");
  if (!categoryOrder.includes(input.category))
    throw new InvalidReportError("category");
  if (!periodOrder.includes(input.period))
    throw new InvalidReportError("period");
}

/**
 * Anonymous submission. In demo mode it is kept in this tab's memory as `pending` — it is
 * never published, persisted or sent anywhere, and never contacts authorities.
 */
export async function submitReport(
  input: HarassmentReportInput,
): Promise<HarassmentReportResult> {
  validate(input);
  // Snap again: whatever the client sent, only the cell centre is kept.
  const position = snapToCell(input.position.lat, input.position.lng);
  const body = {
    lat: position.lat,
    lng: position.lng,
    category: input.category,
    period: input.period,
    consent: true,
  };

  if (USE_API) {
    try {
      return await apiRequest<HarassmentReportResult>("/harassment/reports", defaultLocale, {
        method: "POST",
        body: JSON.stringify(body),
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 429)
        throw new RateLimitedError("rate-limited");
      throw error;
    }
  }

  const now = Date.now();
  submissionTimes = submissionTimes.filter(
    (time) => now - time < REPORT_RATE_WINDOW_MS,
  );
  if (submissionTimes.length >= REPORT_RATE_LIMIT)
    throw new RateLimitedError("rate-limited");
  submissionTimes.push(now);

  await wait(SIMULATED_LATENCY_MS * 3);
  sessionReports.push({
    id: `session-${sessionReports.length + 1}`,
    cellId: position.cellId,
    lat: position.lat,
    lng: position.lng,
    category: input.category,
    period: input.period,
    createdWeek: "",
    status: "pending",
  });
  return { status: "pending" };
}

/** "This looks wrong": queues a cell for moderation review. Changes nothing on the map by itself. */
export async function flagCell(cellId: string): Promise<FlagCellResult> {
  if (USE_API) {
    return apiRequest<FlagCellResult>(
      `/harassment/cells/${encodeURIComponent(cellId)}/flag`,
      defaultLocale,
      { method: "POST" },
    );
  }
  await wait(SIMULATED_LATENCY_MS);
  if (flaggedCells.has(cellId)) return { status: "already-flagged" };
  flaggedCells.add(cellId);
  return { status: "received" };
}
