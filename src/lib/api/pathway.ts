import { cacheLife } from "next/cache";
import { pathwaySteps } from "@/data/pathway";
import { apiRequest } from "@/lib/api/client";
import { USE_API } from "@/lib/constants";
import type { PathwayStep } from "@/types";

export async function getPathwaySteps(): Promise<PathwayStep[]> {
  "use cache";
  cacheLife("hours");
  if (USE_API) return apiRequest<PathwayStep[]>("/pathway");
  return [...pathwaySteps].sort((a, b) => a.order - b.order);
}
