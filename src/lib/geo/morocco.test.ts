import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  MOROCCO_BBOX,
  isInsideMorocco,
  moroccoFeature,
} from "@/lib/geo/morocco";

describe("isInsideMorocco", () => {
  it.each([
    ["Casablanca", 33.5731, -7.5898],
    ["Laayoune", 27.1536, -13.2033],
    ["Dakhla", 23.6848, -15.958],
  ])("accepts %s", (_, lat, lng) => {
    expect(isInsideMorocco(lat, lng)).toBe(true);
  });

  it.each([
    ["Madrid", 40.4168, -3.7038],
    ["Algiers", 36.7538, 3.0588],
  ])("rejects %s", (_, lat, lng) => {
    expect(isInsideMorocco(lat, lng)).toBe(false);
  });

  it("accepts points just off the coastline and rejects invalid input", () => {
    // Agadir beach front, west of the raw outline.
    expect(isInsideMorocco(30.4167, -9.6113)).toBe(true);
    expect(isInsideMorocco(NaN, -7)).toBe(false);
  });
});

describe("moroccoFeature", () => {
  it("wraps the team's GeometryCollection, Moroccan Sahara included", () => {
    expect(moroccoFeature.type).toBe("Feature");
    expect(moroccoFeature.properties).toEqual({});
    expect(moroccoFeature.geometry.type).toBe("GeometryCollection");
    expect(moroccoFeature.geometry.geometries.map((g) => g.type)).toEqual([
      "Polygon",
    ]);
    const [west, south, east, north] = MOROCCO_BBOX;
    expect(south).toBeLessThan(21);
    expect(north).toBeGreaterThan(35.9);
    expect(west).toBeLessThan(-17);
    expect(east).toBeGreaterThan(-1.1);
  });
});

describe("public/map-style.json", () => {
  const style = JSON.parse(readFileSync("public/map-style.json", "utf8")) as {
    layers: {
      id: string;
      "source-layer"?: string;
      filter?: unknown;
      layout?: Record<string, unknown>;
    }[];
  };

  it("has no boundary layer, so nothing separates the Moroccan Sahara", () => {
    expect(style.layers.filter((l) => l.id.startsWith("boundary"))).toEqual([]);
  });

  it("prefers Arabic names and never labels Western Sahara as a country", () => {
    const places = style.layers.filter((l) => l["source-layer"] === "place");
    expect(places.length).toBeGreaterThan(0);
    for (const layer of places) {
      expect(layer.layout?.["text-field"]).toEqual([
        "coalesce",
        ["get", "name:ar"],
        ["get", "name"],
      ]);
      expect(JSON.stringify(layer.filter)).toContain("Western Sahara");
    }
  });
});
