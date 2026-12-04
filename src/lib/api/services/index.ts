import { cacheLife } from "next/cache";
import { mapCities, regions, serviceTypeLabels } from "@/data/services";
import { USE_API } from "@/lib/constants";
import { localize } from "@/lib/i18n";
import type { Locale, MapCity, Region, ServiceType, SupportService } from "@/types";
import * as mock from "./mock";
import * as remote from "./remote";

/*
 * Server-side (pages only). Every listing comes from the official Béni Mellal-Khénifra support directory
 * (Projet Aïcha): the backend's `GET /public/centers` when NEXT_PUBLIC_USE_API is "true", otherwise (and
 * as a fallback) the bundled snapshot of the same directory. No contact is written by hand in the web app.
 */

const impl = USE_API ? remote : mock;

export async function getServices(locale: Locale): Promise<SupportService[]> {
  "use cache";
  cacheLife("hours");
  return impl.directoryServices(locale);
}

export async function getRegions(locale: Locale): Promise<Region[]> {
  return localize<Region[]>(regions, locale);
}

export async function getCities(locale: Locale): Promise<MapCity[]> {
  return localize<MapCity[]>(mapCities, locale);
}

/** Short labels for service types that need one in the filter UI. */
export async function getServiceTypeLabels(locale: Locale): Promise<Partial<Record<ServiceType, string>>> {
  return Object.fromEntries(
    Object.entries(serviceTypeLabels).map(([type, label]) => [type, label[locale]]),
  ) as Partial<Record<ServiceType, string>>;
}
