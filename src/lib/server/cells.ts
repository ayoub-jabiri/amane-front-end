import "server-only";
import { cacheLife } from "next/cache";
import { ALL_FILTERS, groupCellsByCity, snapBounds } from "@/lib/api/harassment/logic";
import { mock as demo } from "@/lib/api/harassment/mock";
import { MIN_PUBLISH_REPORTS, USE_API } from "@/lib/constants";
import { backendZoneCollectionSchema, backendZoneFeatureSchema } from "@/lib/schemas/backend";
import { backendRequest } from "@/lib/server/backend";
import { backendEndpoints } from "@/lib/server/endpoints";
import { backendCategoriesFor, zoneBoxes, zonesToCells, type ZoneCollection } from "@/lib/server/mappers";
import { validItems } from "@/lib/server/validate";
import type { HarassmentCell, HarassmentCityArea, HarassmentFilters, Locale, MapBounds } from "@/types";

/** Zones answer for ~30 s on the backend too; this keeps a busy map from exhausting its per-account limit. */
const CACHE_TTL_MS = 30_000;
const CACHE_MAX_ENTRIES = 200;
const cache = new Map<string, { at: number; zones: ZoneCollection }>();

async function fetchZones(query: URLSearchParams, slot: number): Promise<ZoneCollection> {
  const key = `${slot}?${query}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.zones;
  const collection = await backendRequest(backendEndpoints.mapZones, slot, { query, schema: backendZoneCollectionSchema });
  const zones = { features: validItems(collection.features, backendZoneFeatureSchema, "map zones") };
  if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  cache.set(key, { at: Date.now(), zones });
  return zones;
}

/**
 * Published cells from the backend. `bounds: null` is the national overview (one box per known city).
 * Bounds are snapped to the shared grid so near-identical views hit the same cache entries.
 */
export async function loadCells(
  bounds: MapBounds | null,
  filters: HarassmentFilters,
  locale: Locale,
  slot: number,
): Promise<HarassmentCell[]> {
  const zones = await Promise.all(
    zoneBoxes(bounds && snapBounds(bounds)).map((box) => {
      const query = new URLSearchParams({
        bbox: [box.west, box.south, box.east, box.north].map((n) => n.toFixed(5)).join(","),
        window: "7d",
        geometry: "point",
      });
      if (filters.category !== "all") {
        for (const value of backendCategoriesFor(filters.category)) query.append("category[]", value);
      }
      if (filters.period !== "all") query.set("period", filters.period);
      return fetchZones(query, slot);
    }),
  );
  return zonesToCells(zones, MIN_PUBLISH_REPORTS, locale);
}

async function overviewCells(locale: Locale): Promise<HarassmentCell[]> {
  "use cache";
  cacheLife("minutes");
  try {
    return await loadCells(null, ALL_FILTERS, locale, 0);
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
