import { cellsQuerySchema } from "@/lib/schemas/harassment";
import { loadCells } from "@/lib/server/cells";
import { route } from "@/lib/server/handler";
import { ok } from "@/lib/server/respond";

/** Above BACKEND_TIMEOUT_MS plus one cold-start retry. */
export const maxDuration = 30;

/**
 * Published cells are public aggregates (no user data) and depend only on the URL, so shared
 * caches may keep them as long as the backend does (30 s, then stale for 60 s). Errors are never cached.
 */
const CACHE_CONTROL = "public, s-maxage=30, stale-while-revalidate=60";

/** GET /api/backend/harassment/cells?south=&west=&north=&east=&category=&period=&locale= */
export const GET = route({
  source: "query",
  schema: cellsQuerySchema,
  run: async ({ bounds, filters, locale }, { ip }) =>
    ok(await loadCells(bounds, filters, locale, ip), 200, { "Cache-Control": CACHE_CONTROL }),
});