import { harassmentCategories, reportBands } from "@/data/harassment";
import { MIN_PUBLISH_REPORTS, USE_API } from "@/lib/constants";
import { defaultLocale } from "@/lib/i18n";
import type {
  FlagCellResult,
  HarassmentCell,
  HarassmentCityArea,
  HarassmentFilters,
  HarassmentReportInput,
  HarassmentReportResult,
  HarassmentSummary,
  Locale,
  MapBounds,
} from "@/types";
import { ALL_FILTERS, groupCellsByCity, prepareReport } from "./logic";
import * as mock from "./mock";
import * as remote from "./remote";

/*
 * Client-safe data layer of the anonymous street-level harassment map. Static synthetic data
 * (./mock) unless NEXT_PUBLIC_USE_API is "true", then the same-origin proxy (./remote).
 * Server-rendered pages read the backend through lib/server/cells.ts instead.
 * Failures are `ApiError`s: `kind === "rateLimited"` for too many reports, `"invalid"` for a
 * report that fails validation (its message is "consent-required", "position", "category" or "period").
 */

export * from "./logic";
export { resetHarassmentSession } from "./mock";

const impl = USE_API ? remote : mock;

export function getCells(
  bounds: MapBounds | null = null,
  filters: HarassmentFilters = ALL_FILTERS,
  { simulateLatency = false, locale = defaultLocale }: { simulateLatency?: boolean; locale?: Locale } = {},
): Promise<HarassmentCell[]> {
  return USE_API ? remote.getCells(bounds, filters, locale) : mock.getCells(bounds, filters, locale, simulateLatency);
}

export async function getCityAreas(locale: Locale = defaultLocale): Promise<HarassmentCityArea[]> {
  return groupCellsByCity(await getCells(null, ALL_FILTERS, { locale }), locale);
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

/**
 * Anonymous submission, never sent to authorities. Validated and re-snapped here first; in demo
 * mode it is only kept in this tab's memory as `pending`.
 */
export async function submitReport(input: HarassmentReportInput): Promise<HarassmentReportResult> {
  return impl.submitReport(prepareReport(input));
}

/** "This looks wrong": queues a cell for moderation review. Changes nothing on the map by itself. */
export function flagCell(cellId: string): Promise<FlagCellResult> {
  return impl.flagCell(cellId);
}
