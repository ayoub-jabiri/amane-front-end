import { flagResultSchema, harassmentCellsSchema, reportResultSchema } from "@/lib/schemas/harassment";
import type {
  FlagCellResult,
  HarassmentCell,
  HarassmentFilters,
  HarassmentReportResult,
  Locale,
  MapBounds,
} from "@/types";
import { apiRequest } from "../client";
import { endpoints } from "../endpoints";
import type { PreparedReport } from "./logic";

/*
 * The browser side of the harassment map with NEXT_PUBLIC_USE_API: calls the same-origin proxy
 * (src/app/api/backend), which re-snaps positions and only returns cells with enough reports
 * (never a report, a count, an exact position or a timestamp).
 */

export function getCells(bounds: MapBounds | null, filters: HarassmentFilters, locale: Locale): Promise<HarassmentCell[]> {
  // Only cell labels are translated, so this is the one request that sends the locale.
  return apiRequest(endpoints.harassmentCells(bounds, filters), { schema: harassmentCellsSchema, locale });
}

export function submitReport({ position, category, period }: PreparedReport): Promise<HarassmentReportResult> {
  return apiRequest(endpoints.harassmentReports, {
    method: "POST",
    body: { lat: position.lat, lng: position.lng, category, period, consent: true },
    schema: reportResultSchema,
  });
}

export function flagCell(cellId: string): Promise<FlagCellResult> {
  return apiRequest(endpoints.harassmentCellFlag(cellId), { method: "POST", schema: flagResultSchema });
}
