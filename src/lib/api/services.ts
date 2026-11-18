import { cacheLife } from "next/cache";
import { mapCities, regions, services, serviceTypeLabels } from "@/data/services";
import { apiRequest } from "@/lib/api/client";
import { USE_API } from "@/lib/constants";
import { localize } from "@/lib/i18n";
import type { Locale, MapCity, Region, ServiceType, SupportService } from "@/types";

export async function getServices(locale: Locale): Promise<SupportService[]> {
  "use cache";
  cacheLife("hours");
  if (USE_API) return apiRequest<SupportService[]>("/services", locale);
  return localize<SupportService[]>(services, locale);
}

export async function getRegions(locale: Locale): Promise<Region[]> {
  "use cache";
  cacheLife("days");
  if (USE_API) return apiRequest<Region[]>("/regions", locale);
  return localize<Region[]>(regions, locale);
}

export async function getCities(locale: Locale): Promise<MapCity[]> {
  "use cache";
  cacheLife("days");
  if (USE_API) return apiRequest<MapCity[]>("/cities", locale);
  return localize<MapCity[]>(mapCities, locale);
}

/** Short labels for service types that need one in the filter UI. */
export async function getServiceTypeLabels(locale: Locale): Promise<Partial<Record<ServiceType, string>>> {
  "use cache";
  cacheLife("days");
  return Object.fromEntries(
    Object.entries(serviceTypeLabels).map(([type, label]) => [type, label[locale]]),
  ) as Partial<Record<ServiceType, string>>;
}
