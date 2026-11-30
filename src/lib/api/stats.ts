import { cacheLife } from "next/cache";
import { stats } from "@/data/stats";
import { localize } from "@/lib/i18n";
import type { Locale, Stat } from "@/types";

export async function getStats(locale: Locale): Promise<Stat[]> {
  "use cache";
  cacheLife("hours");
  return localize<Stat[]>(stats, locale);
}
