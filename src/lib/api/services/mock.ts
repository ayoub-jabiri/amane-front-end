import type { BackendServices } from "@/lib/server/mappers";
import type { extraServices as remoteExtraServices } from "./remote";

/** Demo mode: only the curated static listings. */
export const extraServices: typeof remoteExtraServices = async (): Promise<BackendServices> => ({
  services: [],
  regions: [],
  cities: [],
});
