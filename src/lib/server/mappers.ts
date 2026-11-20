import { harassmentCities } from "@/data/harassment";
import { bandFor, citiesFor, locate } from "@/lib/api/harassment";
import { localize } from "@/lib/i18n";
import type {
  HarassmentCategoryId,
  HarassmentCell,
  HarassmentCity,
  HarassmentPeriodId,
  Locale,
  MapBounds,
  MapCity,
  Region,
  ServiceType,
  SupportService,
} from "@/types";

/*
 * Translation between the web app's anonymous harassment-map / services vocabulary and the Himaya
 * API's. Pure functions: the HTTP side lives in the route handlers and `backend.ts`.
 */

/* ----------------------------- harassment categories ----------------------------- */

/** Himaya category sent when a web report is filed. */
export const BACKEND_CATEGORY: Record<HarassmentCategoryId, string> = {
  verbal: "verbal",
  following: "following",
  "unwanted-contact": "physical_contact",
  "work-study": "work_study",
};

/** Himaya categories shown under each web category (also used to filter the zones). */
const BACKEND_CATEGORIES_OF: Record<HarassmentCategoryId, readonly string[]> = {
  verbal: ["verbal", "intimidation"],
  following: ["following", "blocking_path"],
  "unwanted-contact": ["physical_contact", "exposure"],
  "work-study": ["work_study"],
};

export const CATEGORY_IDS = Object.keys(BACKEND_CATEGORY) as HarassmentCategoryId[];
export const PERIOD_IDS: readonly HarassmentPeriodId[] = ["morning", "afternoon", "evening", "night"];

export const isCategoryId = (value: unknown): value is HarassmentCategoryId =>
  typeof value === "string" && (CATEGORY_IDS as string[]).includes(value);
export const isPeriodId = (value: unknown): value is HarassmentPeriodId =>
  typeof value === "string" && (PERIOD_IDS as readonly string[]).includes(value);

export function backendCategoriesFor(category: HarassmentCategoryId): readonly string[] {
  return BACKEND_CATEGORIES_OF[category];
}

function webCategory(backendCategory: string): HarassmentCategoryId | undefined {
  return CATEGORY_IDS.find((id) => BACKEND_CATEGORIES_OF[id].includes(backendCategory));
}

/* --------------------------------- report timing --------------------------------- */

const MOROCCO_TIME_ZONE = "Africa/Casablanca";
/** A local hour comfortably inside each period (matches `periods` in the backend's config/safety.php). */
const PERIOD_HOUR: Record<HarassmentPeriodId, number> = { morning: 9, afternoon: 14, evening: 19, night: 23 };

/**
 * Web reports only carry a time of day. The backend wants a moment in the last 24 h, so this
 * returns the most recent past occurrence of the period (at a fixed hour inside it, Moroccan time).
 */
export function occurredAtFor(period: HarassmentPeriodId, now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: MOROCCO_TIME_ZONE,
    hourCycle: "h23",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(now);
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const hoursBack = (part("hour") - PERIOD_HOUR[period] + 24) % 24;
  const elapsedMs = ((hoursBack * 60 + part("minute")) * 60 + part("second")) * 1000;
  return new Date(now.getTime() - elapsedMs).toISOString();
}

/* ------------------------------------- cells ------------------------------------- */

/** The backend rejects boxes wider than 0.5° on a side. */
const MAX_BOX_DEGREES = 0.49;
const CITY_BOX_HALF_DEGREES = MAX_BOX_DEGREES / 2;

type Box = MapBounds;

const intersect = (a: Box, b: Box): Box | null => {
  const box = {
    south: Math.max(a.south, b.south),
    north: Math.min(a.north, b.north),
    west: Math.max(a.west, b.west),
    east: Math.min(a.east, b.east),
  };
  return box.south < box.north && box.west < box.east ? box : null;
};

/**
 * Boxes to ask the backend for. A small viewport is one request; a wide one (or none: the
 * national overview) is answered with a box around each known city instead.
 */
export function zoneBoxes(bounds: Box | null): Box[] {
  if (bounds && bounds.north - bounds.south <= MAX_BOX_DEGREES && bounds.east - bounds.west <= MAX_BOX_DEGREES) {
    return [bounds];
  }
  const boxes = harassmentCities.map((city) => ({
    south: city.lat - CITY_BOX_HALF_DEGREES,
    north: city.lat + CITY_BOX_HALF_DEGREES,
    west: city.lng - CITY_BOX_HALF_DEGREES,
    east: city.lng + CITY_BOX_HALF_DEGREES,
  }));
  return bounds ? boxes.flatMap((box) => intersect(box, bounds) ?? []) : boxes;
}

export interface ZoneFeature {
  properties: {
    cell_id: string;
    report_count: number;
    top_categories?: string[];
    periods?: string[];
  };
  geometry: { type: "Point"; coordinates: [number, number] };
}

export interface ZoneCollection {
  features: ZoneFeature[];
}

/** Zones (point geometry) to published cells: only cells with enough reports, banded, never raw counts. */
export function zonesToCells(zones: ZoneCollection[], minReports: number, locale: Locale): HarassmentCell[] {
  const cities = citiesFor(locale);
  const cells = new Map<string, HarassmentCell>();
  for (const { properties, geometry } of zones.flatMap((zone) => zone.features)) {
    const band = bandFor(properties.report_count);
    if (properties.report_count < minReports || !band || cells.has(properties.cell_id)) continue;
    const [lng, lat] = geometry.coordinates;
    const topCategories = [
      ...new Set((properties.top_categories ?? []).flatMap((category) => webCategory(category) ?? [])),
    ].slice(0, 3);
    cells.set(properties.cell_id, {
      cellId: properties.cell_id,
      centerLat: lat,
      centerLng: lng,
      band,
      topCategories,
      periods: (properties.periods ?? []).filter(isPeriodId),
      ...locate(cities, lat, lng),
    });
  }
  return [...cells.values()];
}

/* ------------------------------------ services ----------------------------------- */

export interface SupportCenter {
  id: number;
  name: string;
  type: string;
  phone: string;
  latitude: number;
  longitude: number;
}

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
