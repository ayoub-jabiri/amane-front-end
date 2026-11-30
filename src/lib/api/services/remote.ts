import "server-only";
import { services } from "@/data/services";
import { localize } from "@/lib/i18n";
import { fetchSupportCenters } from "@/lib/server/centers";
import { centersToServices, type BackendServices } from "@/lib/server/mappers";
import type { Locale, SupportService } from "@/types";

/**
 * The Himaya support centers, as (not yet verified) services plus the regions/cities they need in
 * the filters. If the backend is down, there are none: the static listings are still served.
 */
export async function extraServices(locale: Locale): Promise<BackendServices> {
  try {
    const knownCities = new Map(
      localize<SupportService[]>(services, locale)
        .filter((service) => service.city)
        .map((service) => [service.city, service.region] as const),
    );
    return centersToServices(await fetchSupportCenters(), locale, knownCities);
  } catch (error) {
    console.error("[services] backend support centers unavailable:", error);
    return { services: [], regions: [], cities: [] };
  }
}
