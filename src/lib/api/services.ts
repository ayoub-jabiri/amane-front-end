import { cacheLife } from "next/cache";
import { mapCities, regions, services } from "@/data/services";
import { apiRequest } from "@/lib/api/client";
import { USE_API } from "@/lib/constants";
import type { MapCity, Region, SupportService } from "@/types";

export async function getServices(): Promise<SupportService[]> {
  "use cache";
  cacheLife("hours");
  if (USE_API) return apiRequest<SupportService[]>("/services");
  return services;
}

export async function getRegions(): Promise<Region[]> {
  "use cache";
  cacheLife("days");
  if (USE_API) return apiRequest<Region[]>("/regions");
  return regions;
}

export async function getCities(): Promise<MapCity[]> {
  "use cache";
  cacheLife("days");
  if (USE_API) return apiRequest<MapCity[]>("/cities");
  return mapCities;
}
