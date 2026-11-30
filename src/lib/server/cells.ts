import "server-only";
import { cacheLife } from "next/cache";
import { ALL_FILTERS, cellsInBounds, groupCellsByCity, needsViewRequest, snapBounds } from "@/lib/api/harassment/logic";
import { mock as demo } from "@/lib/api/harassment/mock";
import { USE_API } from "@/lib/constants";
import { MOROCCO_BBOX } from "@/lib/geo/morocco";
import { backendPublicCellSchema, backendPublicCellsSchema, type PublicCell } from "@/lib/schemas/backend";
import { BackendError, backendRequest } from "@/lib/server/backend";
import { backendEndpoints } from "@/lib/server/endpoints";
import { publicCellsToCells } from "@/lib/server/mappers";
import { validItems } from "@/lib/server/validate";
import type { HarassmentCell, HarassmentCityArea, HarassmentFilters, Locale, MapBounds } from "@/types";

const overlapsMorocco = (bounds: MapBounds) => {
  const [west, south, east, north] = MOROCCO_BBOX;
  return bounds.south < north && bounds.north > south && bounds.west < east && bounds.east > west;
};

/** `GET /public/harassment/cells`. The backend applies the privacy threshold and caches for ~30 s. */
async function fetchPublicCells(
  bounds: MapBounds | null,
  filters: HarassmentFilters,
  ip: string | undefined,
): Promise<PublicCell[]> {
  const query = new URLSearchParams();
  if (bounds) for (const key of ["south", "west", "north", "east"] as const) query.set(key, bounds[key].toFixed(4));
  if (filters.category !== "all") query.set("category", filters.category);
  if (filters.period !== "all") query.set("period", filters.period);
  const reply = await backendRequest(backendEndpoints.publicCells, { query, ip, schema: backendPublicCellsSchema });
  return validItems(reply.data, backendPublicCellSchema, "public cells");
}

/**
 * Published cells. `bounds: null` is the national overview. A small view (after snapping to the
 * shared grid, so near-identical views hit the same caches) is asked for as its own box; a wider
 * one is the national overview cut to the view, since the backend refuses boxes over 0.5°.
 */
export async function loadCells(
  bounds: MapBounds | null,
  filters: HarassmentFilters,
  locale: Locale,
  ip?: string,
): Promise<HarassmentCell[]> {
  if (!bounds) return publicCellsToCells(await fetchPublicCells(null, filters, ip), locale);
  const view = snapBounds(bounds);
  if (!overlapsMorocco(view)) return [];
  if (!needsViewRequest(view)) {
    return cellsInBounds(publicCellsToCells(await fetchPublicCells(null, filters, ip), locale), bounds);
  }
  try {
    return publicCellsToCells(await fetchPublicCells(view, filters, ip), locale);
  } catch (error) {
    // Our own checks already passed, so a 422 here means the box misses Morocco's outline: nothing to show.
    if (error instanceof BackendError && error.status === 422) return [];
    throw error;
  }
}

async function overviewCells(locale: Locale): Promise<HarassmentCell[]> {
  "use cache";
  // The server refreshes as often as the backend's own 30 s cache. `stale` (client router cache)
  // must be at least 5 min for the cells to be part of the route's App Shell; under that, the
  // fetch counts as uncached data and blocks the page ("Blocking Route").
  cacheLife({ stale: 300, revalidate: 30, expire: 300 });
  try {
    return await loadCells(null, ALL_FILTERS, locale);
  } catch (error) {
    console.error("[harassment] backend cells unavailable:", error);
    return [];
  }
}

/**
 * National overview for server-rendered pages. These can't call the same-origin proxy (a server
 * component has no base URL), so they read the backend directly; the client keeps using the proxy.
 */
export async function getOverviewCells(locale: Locale): Promise<HarassmentCell[]> {
  if (!USE_API) return demo.getCells(null, ALL_FILTERS, { locale });
  return overviewCells(locale);
}

export async function getOverviewCityAreas(locale: Locale): Promise<HarassmentCityArea[]> {
  return groupCellsByCity(await getOverviewCells(locale), locale);
}