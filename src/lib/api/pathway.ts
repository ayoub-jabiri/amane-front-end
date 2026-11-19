import { cacheLife } from "next/cache";
import { pathwaySteps } from "@/data/pathway";
import { apiRequest } from "@/lib/api/client";
import { USE_CONTENT_API } from "@/lib/constants";
import { localize } from "@/lib/i18n";
import type { Locale, PathwayStep } from "@/types";

export async function getPathwaySteps(locale: Locale): Promise<PathwayStep[]> {
  "use cache";
  cacheLife("hours");
  if (USE_CONTENT_API) return apiRequest<PathwayStep[]>("/pathway", locale);
  return localize<PathwayStep[]>([...pathwaySteps], locale).sort((a, b) => a.order - b.order);
}
