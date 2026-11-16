/** Street level, like OpenStreetMap at its deepest standard zoom. */
export const MAP_MAX_ZOOM = 19;
export const MAP_MIN_ZOOM = 4;
/** Above this zoom the region circles could be mistaken for precise places, so a notice is shown. */
export const REGION_NOTICE_ZOOM = 11;

/*
 * Default: OpenStreetMap's public tile server. It is fine for light traffic only — heavy production
 * use must move to another provider (see https://operations.osmfoundation.org/policies/tiles/).
 * Swap it via NEXT_PUBLIC_MAP_TILE_URL / NEXT_PUBLIC_MAP_TILE_ATTRIBUTION, and update the consent
 * and privacy copy in src/messages/ar.ts, which name the provider.
 */
export const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ||
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
