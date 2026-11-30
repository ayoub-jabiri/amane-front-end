import { cellsQuerySchema } from "@/lib/schemas/harassment";
import { loadCells } from "@/lib/server/cells";
import { route } from "@/lib/server/handler";

/** Above BACKEND_TIMEOUT_MS plus one cold-start retry. */
export const maxDuration = 30;

/** GET /api/backend/harassment/cells?south=&west=&north=&east=&category=&period=&locale= */
export const GET = route({
  source: "query",
  schema: cellsQuerySchema,
  run: ({ bounds, filters, locale }, { slot }) => loadCells(bounds, filters, locale, slot),
});
