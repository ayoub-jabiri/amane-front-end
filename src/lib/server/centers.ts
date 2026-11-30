import "server-only";
import { harassmentCities } from "@/data/harassment";
import { backendCentersSchema, backendSupportCenterSchema, type SupportCenter } from "@/lib/schemas/backend";
import { backendRequest } from "@/lib/server/backend";
import { backendEndpoints } from "@/lib/server/endpoints";
import { validItems } from "@/lib/server/validate";

const NEAREST_LIMIT = 50;

/**
 * Every support center the backend knows. `GET /centers/nearest` only returns the closest ones to a
 * point, so ask around each known city and merge.
 * The backend still requires a login token here, so this fails until it makes the route public
 * (see `extraServices` in src/lib/api/services/remote.ts).
 */
export async function fetchSupportCenters(): Promise<SupportCenter[]> {
  const lists = await Promise.all(
    harassmentCities.map((city) =>
      backendRequest(backendEndpoints.nearestCenters, {
        schema: backendCentersSchema,
        query: new URLSearchParams({
          latitude: String(city.lat),
          longitude: String(city.lng),
          limit: String(NEAREST_LIMIT),
        }),
      }),
    ),
  );
  const centers = validItems(
    lists.flatMap((list) => list.data),
    backendSupportCenterSchema,
    "support centers",
  );
  return [...new Map(centers.map((center) => [center.id, center])).values()];
}
