import { citiesFor, locate } from "@/lib/api/harassment/logic";
import { localize } from "@/lib/i18n";
import type { PublicCell, SupportCenter } from "@/lib/schemas/backend";
import type { HarassmentCell, HarassmentCity, Locale, MapCity, Region, ServiceType, SupportService } from "@/types";

/*
 * Translation between the web app's harassment-map / services vocabulary and the Himaya API's.
 * Pure functions: the HTTP side lives in the route handlers and `backend.ts`.
 */

/* ------------------------------------- cells ------------------------------------- */

export type { PublicCell, SupportCenter };

/**
 * Published cells from the public API, as is (the backend already applies the privacy threshold
 * and bands), plus the city and landmark the web UI groups and labels them by.
 */
export function publicCellsToCells(cells: readonly PublicCell[], locale: Locale): HarassmentCell[] {
  const cities = citiesFor(locale);
  return cells.map((cell) => ({ ...cell, ...locate(cities, cell.centerLat, cell.centerLng) }));
}

/* ------------------------------------ services ----------------------------------- */

const CENTER_TYPES: Record<string, { type: ServiceType; label: Record<Locale, string> }> = {
  police: {
    type: "police",
    label: { ar: "شرطة", ary: "البوليس", zgh: "ⴱⵓⵍⵉⵙ", en: "Police", fr: "Police" },
  },
  gendarmerie: {
    type: "gendarmerie",
    label: { ar: "الدرك الملكي", ary: "الدرك الملكي", zgh: "ⵜⴰⵊⴰⵏⴷⴰⵔⵎⵉⵜ ⵜⴰⴳⵍⴷⴰⵏⵜ", en: "Royal Gendarmerie", fr: "Gendarmerie royale" },
  },
  hospital: {
    type: "hospital",
    label: { ar: "مستشفى", ary: "سبيطار", zgh: "ⴰⵙⴳⵏⴼⵓ", en: "Hospital", fr: "Hôpital" },
  },
  counseling: {
    type: "listening_center",
    label: { ar: "استماع وتوجيه", ary: "الاستماع والتوجيه", zgh: "ⴰⵙⴼⵍⴷ ⴷ ⵓⵙⵏⵎⴰⵍ", en: "Listening and guidance", fr: "Écoute et orientation" },
  },
  shelter: {
    type: "ngo",
    label: { ar: "إيواء", ary: "مبيت وإيواء", zgh: "ⴰⵙⵏⵙ", en: "Shelter", fr: "Hébergement" },
  },
  legal_aid: {
    type: "ngo",
    label: { ar: "مساعدة قانونية", ary: "معاونة قانونية", zgh: "ⵜⴰⵡⵉⵙⵉ ⵜⴰⵣⵔⴼⴰⵏⵜ", en: "Legal aid", fr: "Aide juridique" },
  },
};

const FALLBACK_CENTER_TYPE = {
  type: "ngo" as const,
  label: { ar: "دعم", ary: "الدعم", zgh: "ⵜⴰⵡⵉⵙⵉ", en: "Support", fr: "Soutien" },
};

/** A center is attached to a known city only when it is this close (degrees, ~55 km). */
const CITY_MATCH_DEGREES = 0.5;

/** Service-map positions are shifted from the harassment map's; Rabat is the reference point in both. */
const SERVICES_MAP_OFFSET = { x: 6, y: 2 };

function nearestCity(cities: readonly HarassmentCity[], lat: number, lng: number) {
  let best: HarassmentCity | undefined;
  let bestDistance = CITY_MATCH_DEGREES;
  for (const city of cities) {
    const distance = Math.hypot(city.lat - lat, city.lng - lng);
    if (distance < bestDistance) {
      best = city;
      bestDistance = distance;
    }
  }
  return best;
}

export interface BackendServices {
  services: SupportService[];
  /** Cities with at least one backend center that the static lists don't know. */
  regions: Region[];
  cities: MapCity[];
}

/**
 * Backend support centers as (unverified) services, plus the regions/cities they need in the filters.
 * `knownCities` maps the city ids of the static lists to their region id.
 */
export function centersToServices(
  centers: readonly SupportCenter[],
  locale: Locale,
  knownCities: ReadonlyMap<string, string> = new Map(),
): BackendServices {
  const cityList = citiesFor(locale);
  const extraCities = new Map<string, HarassmentCity>();

  const services = centers.map<SupportService>((center) => {
    const kind = CENTER_TYPES[center.type] ?? FALLBACK_CENTER_TYPE;
    const city = nearestCity(cityList, center.latitude, center.longitude);
    const knownRegion = city ? knownCities.get(city.id) : undefined;
    if (city && !knownRegion) extraCities.set(city.id, city);
    const label = localize<string>(kind.label, locale);
    return {
      id: `center-${center.id}`,
      name: center.name,
      type: kind.type,
      serviceLabel: label,
      scope: "local",
      region: knownRegion ?? city?.id ?? "",
      city: city?.id ?? "",
      description: label,
      action: { kind: "call", phone: center.phone },
      latitude: center.latitude,
      longitude: center.longitude,
      sourceType: "institutional",
      source: { label: "Himaya", reference: "Himaya support centers directory" },
      verified: false,
    };
  });

  const extras = [...extraCities.values()];
  return {
    services,
    regions: extras.map((city) => ({ id: city.id, name: city.name })),
    cities: extras.map((city) => ({
      id: city.id,
      name: city.name,
      x: city.x + SERVICES_MAP_OFFSET.x,
      y: city.y + SERVICES_MAP_OFFSET.y,
    })),
  };
}
