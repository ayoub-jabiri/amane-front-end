import type { directoryServices as remoteDirectoryServices } from "./remote";
import { directoryEntriesToServices } from "@/lib/server/mappers";
import { snapshotEntries } from "./snapshot";

/** Demo mode (no backend): the bundled snapshot of the same official directory, never invented data. */
export const directoryServices: typeof remoteDirectoryServices = async (locale) =>
  directoryEntriesToServices(snapshotEntries(), locale);
