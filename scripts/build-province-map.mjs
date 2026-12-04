/*
 * Regenerates the services page's province map. Run with `npm run map:provinces`, then review and
 * commit the output:
 *
 *   src/data/province-map.json  SVG paths of the Béni Mellal-Khénifra provinces + a label point each
 *
 * Source: geoBoundaries gbOpen MAR ADM2 (simplified), derived from OpenStreetMap, ODbL 1.0.
 * The ids match `mapCities` in src/data/services.ts.
 */
import { writeFile } from "node:fs/promises";

const SOURCE_API = "https://www.geoboundaries.org/api/current/gbOpen/MAR/ADM2/";
const WIDTH = 400;
const root = new URL("..", import.meta.url);

/** id -> substring of the source `shapeName` (accents normalized away). */
const PROVINCES = {
  khouribga: "Khouribga",
  khenifra: "Khenifra",
  "fkih-ben-salah": "Fquih Ben Saleh",
  "beni-mellal": "Beni Mellal",
  azilal: "Azilal",
};

const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const outerRings = (geometry) =>
  geometry.type === "Polygon"
    ? [geometry.coordinates[0]]
    : geometry.coordinates.map((polygon) => polygon[0]);

function insideRing([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function distanceToSegment([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** The interior point farthest from the edge (grid search): where a label fits best. */
function labelPoint(rings) {
  const points = rings.flat();
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let best = { point: [(minX + maxX) / 2, (minY + maxY) / 2], distance: -1 };
  const steps = 60;
  for (let i = 1; i < steps; i++) {
    for (let j = 1; j < steps; j++) {
      const point = [minX + ((maxX - minX) * i) / steps, minY + ((maxY - minY) * j) / steps];
      if (!rings.some((ring) => insideRing(point, ring))) continue;
      let distance = Infinity;
      for (const ring of rings) {
        for (let k = 0; k < ring.length - 1; k++) {
          distance = Math.min(distance, distanceToSegment(point, ring[k], ring[k + 1]));
        }
      }
      if (distance > best.distance) best = { point, distance };
    }
  }
  return best.point;
}

const meta = await (await fetch(SOURCE_API)).json();
const data = await (await fetch(meta.simplifiedGeometryGeoJSON)).json();

const features = Object.entries(PROVINCES).map(([id, name]) => {
  const feature = data.features.find((f) => plain(f.properties.shapeName).includes(name));
  if (!feature) throw new Error(`Province not found: ${name}`);
  return { id, rings: outerRings(feature.geometry) };
});

const all = features.flatMap((f) => f.rings.flat());
const west = Math.min(...all.map(([lng]) => lng));
const east = Math.max(...all.map(([lng]) => lng));
const south = Math.min(...all.map(([, lat]) => lat));
const north = Math.max(...all.map(([, lat]) => lat));
// Equirectangular, with longitudes shrunk by cos(latitude) so the shapes keep their proportions.
const kx = Math.cos((((north + south) / 2) * Math.PI) / 180);
const scale = WIDTH / ((east - west) * kx);
const height = Math.round((north - south) * scale);
const project = ([lng, lat]) => [(lng - west) * kx * scale, (north - lat) * scale];
const r1 = (value) => Math.round(value * 10) / 10;

const provinces = features.map(({ id, rings }) => {
  const projected = rings.map((ring) => ring.map(project));
  const d = projected
    .map((ring) => `M${ring.map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L")}Z`)
    .join("");
  const [x, y] = labelPoint(projected);
  return { id, d, label: { x: r1((x / WIDTH) * 100), y: r1((y / height) * 100) } };
});

const output = {
  source: `geoBoundaries ${meta.boundaryID} (${meta.boundarySource}), ${meta.boundaryLicense}`,
  width: WIDTH,
  height,
  provinces,
};
await writeFile(new URL("src/data/province-map.json", root), `${JSON.stringify(output, null, 2)}\n`);
console.log(`province-map.json: ${provinces.length} provinces, ${WIDTH}x${height}`);
