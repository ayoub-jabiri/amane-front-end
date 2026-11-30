import { describe, expect, it } from "vitest";
import { centersToServices, publicCellsToCells, type PublicCell, type SupportCenter } from "@/lib/server/mappers";

describe("publicCellsToCells", () => {
  it("keeps the backend's aggregated fields and adds the nearest city", () => {
    const cell: PublicCell = {
      cellId: "evdzsg6",
      centerLat: 33.5928,
      centerLng: -7.6192,
      band: "6-10",
      topCategories: ["verbal"],
      periods: ["night"],
    };
    const [mapped] = publicCellsToCells([cell], "fr");
    expect(mapped).toMatchObject(cell);
    expect(mapped.cityId).toBe("casablanca");
    expect(mapped.label).toBeTruthy();
  });
});
describe("centersToServices", () => {
  const center = (id: number, type: string, latitude: number, longitude: number): SupportCenter => ({
    id,
    name: `Center ${id}`,
    type,
    phone: "+212500000000",
    latitude,
    longitude,
  });

  it("lists centers as unverified local services and adds the cities the static lists lack", () => {
    const known = new Map([["casablanca", "casablanca-settat"]]);
    const { services, regions, cities } = centersToServices(
      [center(1, "counseling", 33.589, -7.6035), center(2, "hospital", 32.3452, -6.356), center(3, "mystery", 32.34, -6.35)],
      "en",
      known,
    );
    expect(services.map((s) => [s.id, s.type, s.region, s.verified, s.scope])).toEqual([
      ["center-1", "listening_center", "casablanca-settat", false, "local"],
      ["center-2", "hospital", "beni-mellal", false, "local"],
      ["center-3", "ngo", "beni-mellal", false, "local"],
    ]);
    expect(services[0].action).toEqual({ kind: "call", phone: "+212500000000" });
    expect(regions.map((r) => r.id)).toEqual(["beni-mellal"]);
    expect(cities.map((c) => c.id)).toEqual(["beni-mellal"]);
  });
});
