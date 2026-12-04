import "server-only";
import { backendDirectoryEntrySchema, backendDirectorySchema, type DirectoryEntry } from "@/lib/schemas/backend";
import { backendRequest } from "@/lib/server/backend";
import { backendEndpoints } from "@/lib/server/endpoints";
import { validItems } from "@/lib/server/validate";

/**
 * Every entry of the official support directory, in one anonymous call to `GET /public/centers`
 * (about 100 entries, cached by the backend and by Next for hours).
 */
export async function fetchDirectoryEntries(): Promise<DirectoryEntry[]> {
  const reply = await backendRequest(backendEndpoints.publicCenters, { schema: backendDirectorySchema });
  return validItems(reply.data, backendDirectoryEntrySchema, "support directory");
}
