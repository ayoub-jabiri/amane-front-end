import { z } from "zod";
import { flagParamsSchema, flagResultSchema } from "@/lib/schemas/harassment";
import { backendRequest } from "@/lib/server/backend";
import { backendEndpoints } from "@/lib/server/endpoints";
import { route } from "@/lib/server/handler";
import type { FlagCellResult } from "@/types";

/** Above BACKEND_TIMEOUT_MS (POSTs are never retried). */
export const maxDuration = 30;

const backendFlagSchema = z.object({ data: flagResultSchema });

/**
 * POST /api/backend/harassment/cells/{cellId}/flag
 * The answer never says whether the cell exists or was hidden: only "received" or "already-flagged".
 */
export const POST = route({
  source: "params",
  schema: flagParamsSchema,
  run: async ({ cellId }, { ip }): Promise<FlagCellResult> => {
    const reply = await backendRequest(backendEndpoints.publicFlag(cellId), {
      method: "POST",
      ip,
      schema: backendFlagSchema,
    });
    return { status: reply.data.status };
  },
});