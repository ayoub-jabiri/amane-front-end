import { invalid, ok } from "@/lib/server/respond";
import type { FlagCellResult } from "@/types";

/** Geohash cell ids returned by the backend (precision 7). */
const CELL_ID = /^[0-9b-hjkmnp-z]{7}$/;

// The backend has no moderation queue yet (see "Next Immediate Task" in its CHANGELOG), so flags are only
// logged and de-duplicated for the lifetime of this server process. Replace with an API call once it exists.
const flagged: Set<string> = ((globalThis as { __amaneFlagged?: Set<string> }).__amaneFlagged ??= new Set());

/** POST /api/backend/harassment/cells/{cellId}/flag */
export async function POST(_request: Request, { params }: { params: Promise<{ cellId: string }> }) {
  const { cellId } = await params;
  if (!CELL_ID.test(cellId)) return invalid("Unknown cell");
  if (flagged.has(cellId)) return ok<FlagCellResult>({ status: "already-flagged" });
  flagged.add(cellId);
  console.info("[moderation] cell flagged as wrong:", cellId);
  return ok<FlagCellResult>({ status: "received" });
}
