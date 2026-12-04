import snapshot from "@/data/support-directory.json";
import { backendDirectoryEntrySchema, type DirectoryEntry } from "@/lib/schemas/backend";
import { validItems } from "@/lib/server/validate";

/**
 * The official directory as last copied from the backend (`npm run directory:sync`): the same real entries,
 * used by the offline demo and as the fallback when the backend is unreachable. Never edit it by hand.
 */
export function snapshotEntries(): DirectoryEntry[] {
  return validItems(snapshot as unknown[], backendDirectoryEntrySchema, "support directory snapshot");
}
