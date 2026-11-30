import { flagParamsSchema } from "@/lib/schemas/harassment";
import { route } from "@/lib/server/handler";
import type { FlagCellResult } from "@/types";

export const maxDuration = 30;

// The backend has no moderation queue yet (see "Next Immediate Task" in its CHANGELOG), so flags are only
// logged and de-duplicated for the lifetime of this server process. Replace with an API call once it exists.
const flagged: Set<string> = ((globalThis as { __amaneFlagged?: Set<string> }).__amaneFlagged ??= new Set());

/** POST /api/backend/harassment/cells/{cellId}/flag */
export const POST = route({
  source: "params",
  schema: flagParamsSchema,
  run: ({ cellId }): FlagCellResult => {
    if (flagged.has(cellId)) return { status: "already-flagged" };
    flagged.add(cellId);
    console.info("[moderation] cell flagged as wrong:", cellId);
    return { status: "received" };
  },
});
