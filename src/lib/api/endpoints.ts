import type { HarassmentFilters, MapBounds } from "@/types";

/** Paths under the same-origin proxy (`API_URL`, src/app/api/backend). */
export const endpoints = {
  chat: "/chat",
  harassmentReports: "/harassment/reports",
  harassmentCellFlag: (cellId: string) => `/harassment/cells/${encodeURIComponent(cellId)}/flag`,
  harassmentCells(bounds: MapBounds | null, filters: HarassmentFilters) {
    const params = new URLSearchParams();
    if (bounds) for (const [key, value] of Object.entries(bounds)) params.set(key, value.toFixed(4));
    if (filters.category !== "all") params.set("category", filters.category);
    if (filters.period !== "all") params.set("period", filters.period);
    const query = params.toString();
    return query ? `/harassment/cells?${query}` : "/harassment/cells";
  },
} as const;
