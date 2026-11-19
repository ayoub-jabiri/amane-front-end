import { cacheLife } from "next/cache";
import { stats } from "@/data/stats";
import { apiRequest } from "@/lib/api/client";
import { USE_CONTENT_API } from "@/lib/constants";
import { localize } from "@/lib/i18n";
import type { Locale, Stat } from "@/types";

export async function getStats(locale: Locale): Promise<Stat[]> {
  "use cache";
  cacheLife("hours");
  if (USE_CONTENT_API) return apiRequest<Stat[]>("/stats", locale);
  return localize<Stat[]>(stats, locale);
}
