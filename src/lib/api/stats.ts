import { cacheLife } from "next/cache";
import { stats } from "@/data/stats";
import { apiRequest } from "@/lib/api/client";
import { USE_API } from "@/lib/constants";
import type { Stat } from "@/types";

export async function getStats(): Promise<Stat[]> {
  "use cache";
  cacheLife("hours");
  if (USE_API) return apiRequest<Stat[]>("/stats");
  return stats;
}
