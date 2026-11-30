import "server-only";
import type { BackendServices } from "@/lib/server/mappers";
import type { Locale } from "@/types";

/**
 * The Himaya support centers, as (not yet verified) services plus the regions/cities they need in
 * the filters. None for now: only the static listings are served.
 *
 * TODO: `GET /centers/nearest` still requires a login token and the proxy is anonymous. Once the
 * backend makes it public, return
 * `centersToServices(await fetchSupportCenters(), locale, knownCities)` here (see
 * src/lib/server/centers.ts and `centersToServices` in src/lib/server/mappers.ts), where
 * `knownCities` maps each static service's city to its region, inside a try/catch that returns
 * no extras when the backend is down.
 */
export async function extraServices(locale: Locale): Promise<BackendServices> {
  void locale;
  return { services: [], regions: [], cities: [] };
}