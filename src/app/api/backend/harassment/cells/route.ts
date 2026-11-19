import { isLocale, defaultLocale } from "@/lib/i18n";
import { pickSlot } from "@/lib/server/backend";
import { loadCells } from "@/lib/server/cells";
import { isCategoryId, isPeriodId } from "@/lib/server/mappers";
import { fail, invalid, ok } from "@/lib/server/respond";
import type { HarassmentFilters, MapBounds } from "@/types";

function readBounds(params: URLSearchParams): MapBounds | null {
  const values = (["south", "west", "north", "east"] as const).map((key) => {
    const raw = params.get(key);
    return raw === null || raw.trim() === "" ? NaN : Number(raw);
  });
  if (!values.every(Number.isFinite)) return null;
  const [south, west, north, east] = values;
  return { south, west, north, east };
}

/** GET /api/backend/harassment/cells?south=&west=&north=&east=&category=&period=&locale= */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const category = params.get("category") ?? "all";
  const period = params.get("period") ?? "all";
  if (category !== "all" && !isCategoryId(category)) return invalid("Unknown category");
  if (period !== "all" && !isPeriodId(period)) return invalid("Unknown period");
  const filters: HarassmentFilters = {
    category: isCategoryId(category) ? category : "all",
    period: isPeriodId(period) ? period : "all",
  };
  const locale = params.get("locale");

  try {
    return ok(
      await loadCells(readBounds(params), filters, isLocale(locale) ? locale : defaultLocale, pickSlot(request.headers)),
    );
  } catch (error) {
    return fail(error);
  }
}
