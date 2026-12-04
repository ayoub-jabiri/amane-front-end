import "server-only";
import { fetchDirectoryEntries } from "@/lib/server/centers";
import { directoryEntriesToServices } from "@/lib/server/mappers";
import type { Locale, SupportService } from "@/types";
import { snapshotEntries } from "./snapshot";

/**
 * The official support directory from the backend (`GET /public/centers`) as services. If the backend
 * is down or answers nothing, the bundled snapshot of the same directory is used, so the page, the
 * chat helplines and the sources never end up empty.
 */
export async function directoryServices(locale: Locale): Promise<SupportService[]> {
  try {
    const entries = await fetchDirectoryEntries();
    if (entries.length > 0) return directoryEntriesToServices(entries, locale);
  } catch (error) {
    console.warn("[services] support directory unavailable, using the bundled snapshot:", error);
  }
  return directoryEntriesToServices(snapshotEntries(), locale);
}
