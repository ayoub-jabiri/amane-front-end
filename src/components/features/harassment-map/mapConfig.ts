/** Street level, like OpenStreetMap at its deepest standard zoom. */
export const MAP_MAX_ZOOM = 19;
export const MAP_MIN_ZOOM = 4;
/** From this zoom the circles could be mistaken for precise spots, so the "approximate areas" notice is shown. */
export const APPROXIMATE_NOTICE_ZOOM = 13;
/** Opens on the whole country, the Moroccan Sahara included. */
export const MOROCCO_VIEW = { longitude: -7, latitude: 28.5, zoom: 4.5 };

/*
 * Default: public/map-style.json — the OpenFreeMap "liberty" style without boundary layers or
 * Western Sahara labels, produced by `npm run map:assets` (scripts/build-map-assets.mjs).
 * Point NEXT_PUBLIC_MAP_STYLE_URL at another MapLibre style (e.g. a self-hosted PMTiles style)
 * to switch provider, and update the consent/privacy copy in src/messages/ar.ts, which names it.
 */
export const MAP_STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL || "/map-style.json";
export const MAP_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
  '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank">&copy; OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';
