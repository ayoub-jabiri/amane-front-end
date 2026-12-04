import { harassmentCategories, reportBands } from "@/data/harassment";
import { MIN_PUBLISH_REPORTS, USE_API } from "@/lib/constants";
import { defaultLocale } from "@/lib/i18n";
import { flagResultSchema, harassmentCellsSchema, reportResultSchema } from "@/lib/schemas/harassment";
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
import { apiRequest } from "../client";
import { ALL_FILTERS, cellsPath, type GetCellsOptions, groupCellsByCity, type HarassmentImpl, prepareReport } from "./logic";
import { mock } from "./mock";

/*
 * Client-safe data layer of the anonymous street-level harassment map. Static synthetic data
 * (./mock) unless NEXT_PUBLIC_USE_API is "true", then the same-origin proxy (src/app/api/backend),
 * which re-snaps positions and only returns cells with enough reports (never a report, a count,
 * an exact position or a timestamp). Server-rendered pages read the backend through
 * lib/server/cells.ts instead.
 * Failures are `ApiError`s: `kind === "rateLimited"` for too many reports, `"invalid"` for a
 * report that fails validation (its message is "consent-required", "position", "category" or "period").
 */

export * from "./logic";
export { resetHarassmentSession } from "./mock";

const remote: HarassmentImpl = {
  // Only cell labels are translated, so this is the one request that sends the locale.
  getCells: (bounds, filters, { locale, signal }) =>
    apiRequest(cellsPath(bounds, filters), { schema: harassmentCellsSchema, locale, signal }),
  submitReport: ({ position, category, period, evidenceReference }) =>
    apiRequest("/harassment/reports", {
      method: "POST",
      body: { lat: position.lat, lng: position.lng, category, period, consent: true, ...(evidenceReference ? { evidence_reference: evidenceReference } : {}) },
      schema: reportResultSchema,
    }),
  flagCell: (cellId) =>
    apiRequest(`/harassment/cells/${encodeURIComponent(cellId)}/flag`, { method: "POST", schema: flagResultSchema }),
};

const impl: HarassmentImpl = USE_API ? remote : mock;

export function getCells(
  bounds: MapBounds | null = null,
  filters: HarassmentFilters = ALL_FILTERS,
  { simulateLatency = false, locale = defaultLocale, signal }: Partial<GetCellsOptions> = {},
): Promise<HarassmentCell[]> {
  return impl.getCells(bounds, filters, { locale, simulateLatency, signal });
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
