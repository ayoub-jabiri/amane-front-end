import { harassmentCities } from "@/data/harassment";
import { backendRequest } from "@/lib/server/backend";
import type { SupportCenter } from "@/lib/server/mappers";

const NEAREST_LIMIT = 50;
/** Centers are shared, public listings: one technical account is enough for all of them. */
const CENTERS_SLOT = 0;

/**
 * Every support center the backend knows. `GET /centers/nearest` only returns the closest ones to a
 * point, so ask around each known city and merge.
 */
export async function fetchSupportCenters(): Promise<SupportCenter[]> {
  const lists = await Promise.all(
    harassmentCities.map((city) =>
      backendRequest<{ data: SupportCenter[] }>("/centers/nearest", CENTERS_SLOT, {
        query: new URLSearchParams({
          latitude: String(city.lat),
          longitude: String(city.lng),
          limit: String(NEAREST_LIMIT),
        }),
      }),
    ),
  );
  return [...new Map(lists.flatMap((list) => list.data).map((center) => [center.id, center])).values()];
}
