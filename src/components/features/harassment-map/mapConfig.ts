import type { Locale } from "@/types";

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
 * to switch provider, and update the consent/privacy copy in src/messages/*.ts, which names it.
 */
export const MAP_STYLE_URL =
  process.env.NEXT_PUBLIC_MAP_STYLE_URL || "/map-style.json";
export const MAP_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
  '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank">&copy; OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';

const ARABIC_NAME = JSON.stringify(["get", "name:ar"]);

/**
 * Name keys tried before the style's own `name` fallback. OpenMapTiles carries few of them
 * (no `name:ary`/`name:zgh` today), so each chain ends with something readable for that page.
 */
const LABEL_KEYS: Record<Exclude<Locale, "ar">, readonly string[]> = {
  ary: ["name:ary", "name:ar"],
  zgh: ["name:zgh", "name:ber", "name:fr", "name:latin"],
  fr: ["name:fr", "name:latin"],
  en: ["name:en", "name:latin"],
};

/**
 * The style labels places with `name:ar` (falling back to `name`). For another locale this swaps
 * in that locale's name keys (`LABEL_KEYS`), so Arabic-only names stay readable.
 * Only meant for `text-field`: filters keep their own name keys.
 */
export function localizeTextField(value: unknown, locale: Locale): unknown {
  if (locale === "ar" || !Array.isArray(value)) return value;
  return value.flatMap((item) =>
    JSON.stringify(item) === ARABIC_NAME
      ? LABEL_KEYS[locale].map((key) => ["get", key])
      : [localizeTextField(item, locale)],
  );
}
