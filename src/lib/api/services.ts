import { cacheLife } from "next/cache";
import { mapCities, regions, services, serviceTypeLabels } from "@/data/services";
import { USE_API } from "@/lib/constants";
import { localize } from "@/lib/i18n";
import { fetchSupportCenters } from "@/lib/server/centers";
import { centersToServices, type BackendServices } from "@/lib/server/mappers";
import type { Locale, MapCity, Region, ServiceType, SupportService } from "@/types";

/**
 * With NEXT_PUBLIC_USE_API the curated static listings are completed with the support centers of
 * the Himaya backend (shown as not yet verified). If the backend is down, the static listings
 * are still served.
 */
async function backendServices(locale: Locale): Promise<BackendServices> {
  const empty: BackendServices = { services: [], regions: [], cities: [] };
  if (!USE_API) return empty;
  try {
    const knownCities = new Map(
      localize<SupportService[]>(services, locale)
        .filter((service) => service.city)
        .map((service) => [service.city, service.region] as const),
    );
    return centersToServices(await fetchSupportCenters(), locale, knownCities);
  } catch (error) {
    console.error("[services] backend support centers unavailable:", error);
    return empty;
  }
}

export async function getServices(locale: Locale): Promise<SupportService[]> {
  "use cache";
  cacheLife("hours");
  return [...localize<SupportService[]>(services, locale), ...(await backendServices(locale)).services];
}

export async function getRegions(locale: Locale): Promise<Region[]> {
  "use cache";
  cacheLife("days");
  return [...localize<Region[]>(regions, locale), ...(await backendServices(locale)).regions];
}

export async function getCities(locale: Locale): Promise<MapCity[]> {
  "use cache";
  cacheLife("days");
  return [...localize<MapCity[]>(mapCities, locale), ...(await backendServices(locale)).cities];
}

/** Short labels for service types that need one in the filter UI. */
export async function getServiceTypeLabels(locale: Locale): Promise<Partial<Record<ServiceType, string>>> {
  "use cache";
  cacheLife("days");
  return Object.fromEntries(
    Object.entries(serviceTypeLabels).map(([type, label]) => [type, label[locale]]),
  ) as Partial<Record<ServiceType, string>>;
}
