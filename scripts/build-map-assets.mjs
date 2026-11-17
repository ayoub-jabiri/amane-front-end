/*
 * Regenerates the map's static assets. Run with `npm run map:assets`, then review and commit
 * the output:
 *
 *   public/map-style.json              OpenFreeMap "liberty" style, cleaned (see cleanStyle below)
 *   src/data/morocco-buffered.geojson  Morocco outline buffered by BUFFER_KM, used by isInsideMorocco
 *
 * Source outline: src/data/morocco.geojson (one Polygon including the Moroccan Sahara).
 */
import { readFile, writeFile } from "node:fs/promises";
import { buffer } from "@turf/buffer";

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const BUFFER_KM = 5;
const root = new URL("..", import.meta.url);

// Country labels for the Western Sahara are hidden; the area belongs to the Morocco outline.
const notWesternSahara = [
  "!",
  [
    "any",
    ["==", ["get", "iso_a2"], "EH"],
    ["in", "Western Sahara", ["coalesce", ["get", "name:en"], ""]],
    ["in", "Western Sahara", ["coalesce", ["get", "name"], ""]],
    ["in", "Sahrawi", ["coalesce", ["get", "name:en"], ""]],
    ["in", "الصحراء الغربية", ["coalesce", ["get", "name:ar"], ""]],
  ],
];

const arabicName = ["coalesce", ["get", "name:ar"], ["get", "name"]];

/**
 * - drops every `boundary*` layer, so no country or disputed line splits Morocco
 *   (the Morocco outline is drawn by the app from morocco.geojson instead);
 * - shows `name:ar`, falling back to `name`, for every name label;
 * - filters Western Sahara out of all place labels.
 */
export function cleanStyle(style) {
  const layers = style.layers
    .filter((layer) => !layer.id.startsWith("boundary"))
    .map((layer) => {
      const textField = layer.layout?.["text-field"];
      if (!textField || !JSON.stringify(textField).includes('"name')) {
        return layer;
      }
      const next = {
        ...layer,
        layout: { ...layer.layout, "text-field": arabicName },
      };
      if (layer["source-layer"] === "place") {
        next.filter = layer.filter
          ? ["all", layer.filter, notWesternSahara]
          : notWesternSahara;
      }
      return next;
    });
  return {
    ...style,
    name: "Amane (OpenFreeMap liberty, cleaned)",
    metadata: {
      ...style.metadata,
      "amane:source": STYLE_URL,
      "amane:generator": "scripts/build-map-assets.mjs",
    },
    layers,
  };
}

const round = (value) => Math.round(value * 1e4) / 1e4;
const roundCoords = (coords) =>
  typeof coords[0] === "number" ? coords.map(round) : coords.map(roundCoords);

async function buildStyle() {
  const res = await fetch(STYLE_URL);
  if (!res.ok) throw new Error(`Style request failed: ${res.status}`);
  const style = cleanStyle(await res.json());
  await writeFile(
    new URL("public/map-style.json", root),
    `${JSON.stringify(style, null, 2)}\n`,
  );
  console.log(`map-style.json: ${style.layers.length} layers`);
}

async function buildBufferedOutline() {
  const data = JSON.parse(
    await readFile(new URL("src/data/morocco.geojson", root), "utf8"),
  );
  const feature = { type: "Feature", properties: {}, geometry: data };
  const result = buffer(feature, BUFFER_KM, { units: "kilometers" });
  const [buffered] =
    result.type === "FeatureCollection" ? result.features : [result];
  const geometry = {
    ...buffered.geometry,
    coordinates: roundCoords(buffered.geometry.coordinates),
  };
  await writeFile(
    new URL("src/data/morocco-buffered.geojson", root),
    `${JSON.stringify(geometry)}\n`,
  );
  console.log(`morocco-buffered.geojson: ${geometry.type}, +${BUFFER_KM} km`);
}

await Promise.all([buildStyle(), buildBufferedOutline()]);
