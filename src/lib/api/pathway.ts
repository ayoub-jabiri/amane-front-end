import { cacheLife } from "next/cache";
import { pathwaySteps } from "@/data/pathway";
import { localize } from "@/lib/i18n";
import type { Locale, PathwayStep } from "@/types";

export async function getPathwaySteps(locale: Locale): Promise<PathwayStep[]> {
  "use cache";
  cacheLife("hours");
  return localize<PathwayStep[]>([...pathwaySteps], locale).sort((a, b) => a.order - b.order);
}
