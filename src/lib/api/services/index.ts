import { cacheLife } from "next/cache";
import { mapCities, regions, services, serviceTypeLabels } from "@/data/services";
import { USE_API } from "@/lib/constants";
import { localize } from "@/lib/i18n";
import type { Locale, MapCity, Region, ServiceType, SupportService } from "@/types";
import * as mock from "./mock";
import * as remote from "./remote";

/*
 * Server-side (pages only). The curated static listings, completed with NEXT_PUBLIC_USE_API by
 * the support centers of the Himaya backend (shown as not yet verified).
 */

const impl = USE_API ? remote : mock;

export async function getServices(locale: Locale): Promise<SupportService[]> {
  "use cache";
  cacheLife("hours");
  return [...localize<SupportService[]>(services, locale), ...(await impl.extraServices(locale)).services];
}

export async function getRegions(locale: Locale): Promise<Region[]> {
  "use cache";
  cacheLife("days");
  return [...localize<Region[]>(regions, locale), ...(await impl.extraServices(locale)).regions];
}

export async function getCities(locale: Locale): Promise<MapCity[]> {
  "use cache";
  cacheLife("days");
  return [...localize<MapCity[]>(mapCities, locale), ...(await impl.extraServices(locale)).cities];
}

/** Short labels for service types that need one in the filter UI. */
export async function getServiceTypeLabels(locale: Locale): Promise<Partial<Record<ServiceType, string>>> {
  "use cache";
  cacheLife("days");
  return Object.fromEntries(
    Object.entries(serviceTypeLabels).map(([type, label]) => [type, label[locale]]),
  ) as Partial<Record<ServiceType, string>>;
}
