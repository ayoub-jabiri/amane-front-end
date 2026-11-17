import { bbox } from "@turf/bbox";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import type {
  Feature,
  GeometryCollection,
  MultiPolygon,
  Polygon,
  Position,
} from "geojson";
import moroccoBuffered from "@/data/morocco-buffered.geojson";
import moroccoGeometry from "@/data/morocco.geojson";

/** The official outline, including the Moroccan Sahara, as one Feature. */
export const moroccoFeature: Feature<GeometryCollection> = {
  type: "Feature",
  properties: {},
  geometry: moroccoGeometry as GeometryCollection,
};

/** [west, south, east, north] of the outline. */
export const MOROCCO_BBOX = bbox(moroccoFeature) as [
  number,
  number,
  number,
  number,
];

/** How far (in degrees) the camera may pan beyond the outline. */
const PAN_PADDING = 3;

export const MOROCCO_MAX_BOUNDS: [number, number, number, number] = [
  MOROCCO_BBOX[0] - PAN_PADDING,
  MOROCCO_BBOX[1] - PAN_PADDING,
  MOROCCO_BBOX[2] + PAN_PADDING,
  MOROCCO_BBOX[3] + PAN_PADDING,
];

const signedArea = (ring: Position[]) =>
  ring.reduce((sum, [x1, y1], i) => {
    const [x2, y2] = ring[(i + 1) % ring.length];
    return sum + (x2 - x1) * (y2 + y1);
  }, 0);

/** A frame around Morocco with the outline cut out, used to dim everything outside it. */
export function moroccoMask(): Feature<Polygon> {
  const [west, south, east, north] = MOROCCO_MAX_BOUNDS;
  const outer: Position[] = [
    [west - 10, south - 10],
    [east + 10, south - 10],
    [east + 10, north + 10],
    [west - 10, north + 10],
    [west - 10, south - 10],
  ];
  const holes = moroccoFeature.geometry.geometries.flatMap((geometry) =>
    geometry.type === "Polygon" ? [geometry.coordinates[0]] : [],
  );
  // A hole must wind the opposite way to its outer ring.
  const outerSign = Math.sign(signedArea(outer));
  return {
    type: "Feature",
    properties: {},
    geometry: {
      type: "Polygon",
      coordinates: [
        outer,
        ...holes.map((ring) =>
          Math.sign(signedArea(ring)) === outerSign
            ? [...ring].reverse()
            : ring,
        ),
      ],
    },
  };
}

const insideArea: Feature<Polygon | MultiPolygon> = {
  type: "Feature",
  properties: {},
  geometry: moroccoBuffered as Polygon | MultiPolygon,
};

/**
 * True for points inside Morocco (including the Moroccan Sahara). The outline is buffered by a
 * few km (see scripts/build-map-assets.mjs) so beaches, ports and snapped coastal cells pass.
 */
export function isInsideMorocco(lat: number, lng: number) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return booleanPointInPolygon([lng, lat], insideArea);
}
