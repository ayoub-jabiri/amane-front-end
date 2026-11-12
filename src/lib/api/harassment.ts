import {
  harassmentAggregates,
  harassmentCategories,
  harassmentGuidanceLinks,
  harassmentPeriods,
  harassmentRegions,
  MIN_REPORTS_TO_DISPLAY,
  reportBands,
} from "@/data/harassment";
import type {
  AggregatedHarassmentArea,
  AnonymousHarassmentReportInput,
  AnonymousHarassmentReportResult,
  GuidanceLink,
  HarassmentCategory,
  HarassmentFilters,
  HarassmentPeriod,
  HarassmentRegion,
  HarassmentSummary,
  ReportBand,
} from "@/types";

/*
 * Client-safe data layer for the anonymous harassment map.
 * Static demo data only — this feature is intentionally NOT connected to the backend yet.
 *
 * Future endpoints (swap the bodies below, keep the signatures):
 *   GET  /api/v1/harassment-map/areas?category=&period=   -> AggregatedHarassmentArea[]
 *   GET  /api/v1/harassment-map/categories                -> HarassmentCategory[]
 *   POST /api/v1/harassment-reports                       -> AnonymousHarassmentReportResult
 *
 * The backend must enforce spatial aggregation, minimum-count suppression, rate limits,
 * moderation, retention limits and protection against differencing attacks. The UI must
 * never receive raw counts, coordinates, timestamps or record ids.
 */

const SIMULATED_LATENCY_MS = 250;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const validBands = new Set<ReportBand>(reportBands);

export const ALL_FILTERS: HarassmentFilters = {
  category: "all",
  period: "all",
};

/** Pure, synchronous aggregation used by both the server render and client filtering. */
export function selectAggregatedAreas(
  filters: HarassmentFilters,
): AggregatedHarassmentArea[] {
  const areas: AggregatedHarassmentArea[] = [];

  for (const region of harassmentRegions) {
    const cells = harassmentAggregates[region.id];
    const band = cells?.[`${filters.category}:${filters.period}`];
    // Suppression: no band (below the minimum) means the region is not shown at all.
    if (!cells || !band || !validBands.has(band)) continue;

    const categories =
      filters.category === "all"
        ? harassmentCategories.flatMap((category) => {
            const categoryBand = cells[`${category.id}:${filters.period}`];
            return categoryBand && validBands.has(categoryBand)
              ? [{ id: category.id, band: categoryBand }]
              : [];
          })
        : [{ id: filters.category, band }];

    areas.push({
      regionId: region.id,
      name: region.name,
      x: region.x,
      y: region.y,
      lat: region.lat,
      lng: region.lng,
      band,
      categories,
    });
  }

  return areas;
}

export async function getAggregatedHarassmentAreas(
  filters: HarassmentFilters = ALL_FILTERS,
  { simulateLatency = false }: { simulateLatency?: boolean } = {},
): Promise<AggregatedHarassmentArea[]> {
  if (simulateLatency) await wait(SIMULATED_LATENCY_MS);
  return selectAggregatedAreas(filters);
}

export async function getHarassmentCategories(): Promise<HarassmentCategory[]> {
  return harassmentCategories;
}

export async function getHarassmentPeriods(): Promise<HarassmentPeriod[]> {
  return harassmentPeriods;
}

/** Broad regions offered in the anonymous form (manual choice, never geolocation). */
export async function getHarassmentRegions(): Promise<HarassmentRegion[]> {
  return harassmentRegions;
}

export async function getHarassmentGuidanceLinks(): Promise<GuidanceLink[]> {
  return harassmentGuidanceLinks;
}

export async function getHarassmentSummary(): Promise<HarassmentSummary> {
  return {
    regionsRepresented: selectAggregatedAreas(ALL_FILTERS).length,
    bands: reportBands,
    categoriesCovered: harassmentCategories.length,
    minimumReports: MIN_REPORTS_TO_DISPLAY,
  };
}

export class InvalidReportError extends Error {}

/**
 * Simulated anonymous submission. Nothing is sent, stored, logged or persisted:
 * it validates the broad fields, waits briefly and returns. It never contacts
 * authorities, triggers SOS, or creates an official complaint.
 */
export async function submitAnonymousHarassmentReport(
  input: AnonymousHarassmentReportInput,
): Promise<AnonymousHarassmentReportResult> {
  if (input.consent !== true) throw new InvalidReportError("consent-required");
  if (!harassmentRegions.some((region) => region.id === input.regionId))
    throw new InvalidReportError("region");
  if (
    !harassmentCategories.some((category) => category.id === input.categoryId)
  ) {
    throw new InvalidReportError("category");
  }
  if (
    input.periodId &&
    !harassmentPeriods.some((period) => period.id === input.periodId)
  ) {
    throw new InvalidReportError("period");
  }

  await wait(SIMULATED_LATENCY_MS * 3);
  return { status: "simulated" };
}
