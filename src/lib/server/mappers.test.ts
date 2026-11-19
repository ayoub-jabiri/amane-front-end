import { describe, expect, it } from "vitest";
import { credentialsFor, pickSlot } from "@/lib/server/backend";
import {
  centersToServices,
  occurredAtFor,
  zoneBoxes,
  zonesToCells,
  type SupportCenter,
  type ZoneFeature,
} from "@/lib/server/mappers";

function zone(cellId: string, reportCount: number, extra: Partial<ZoneFeature["properties"]> = {}): { features: ZoneFeature[] } {
  return {
    features: [
      {
        properties: { cell_id: cellId, report_count: reportCount, ...extra },
        geometry: { type: "Point", coordinates: [-7.6192, 33.5928] },
      },
    ],
  };
}

describe("zonesToCells", () => {
  it("only publishes cells with enough reports, as bands without counts", () => {
    const cells = zonesToCells([zone("a", 2), zone("b", 3), zone("c", 7), zone("d", 12)], 3, "en");
    expect(cells.map((cell) => [cell.cellId, cell.band])).toEqual([
      ["b", "3-5"],
      ["c", "6-10"],
      ["d", "11+"],
    ]);
  });

  it("maps backend categories to the web ones, dropping unknown ones, and merges overlapping boxes", () => {
    const [cell, ...rest] = zonesToCells(
      [
        zone("a", 5, { top_categories: ["intimidation", "other", "verbal", "physical_contact"], periods: ["night", "bogus"] }),
        zone("a", 5),
      ],
      3,
      "fr",
    );
    expect(rest).toEqual([]);
    expect(cell.topCategories).toEqual(["verbal", "unwanted-contact"]);
    expect(cell.periods).toEqual(["night"]);
    expect(cell.cityId).toBe("casablanca");
  });
});

describe("zoneBoxes", () => {
  it("uses a small viewport as is, and city boxes for anything wider", () => {
    const small = { south: 32.3, west: -6.4, north: 32.4, east: -6.3 };
    expect(zoneBoxes(small)).toEqual([small]);

    const national = zoneBoxes(null);
    expect(national.length).toBeGreaterThan(5);
    for (const box of national) {
      expect(box.north - box.south).toBeLessThan(0.5);
      expect(box.east - box.west).toBeLessThan(0.5);
    }

    const wideAroundRabat = zoneBoxes({ south: 33.5, west: -7.5, north: 34.5, east: -6.5 });
    expect(wideAroundRabat.length).toBeGreaterThanOrEqual(1);
    for (const box of wideAroundRabat) expect(box.south).toBeGreaterThanOrEqual(33.5);
  });
});

describe("occurredAtFor", () => {
  it("returns the latest past occurrence of the period, within 24 h, at a Moroccan local hour inside it", () => {
    const now = new Date("2026-11-19T14:30:00Z");
    const localHour = (date: Date) =>
      Number(
        new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Casablanca", hourCycle: "h23", hour: "numeric" }).format(date),
      );
    const expected = { morning: 9, afternoon: 14, evening: 19, night: 23 } as const;
    for (const period of ["morning", "afternoon", "evening", "night"] as const) {
      const occurredAt = new Date(occurredAtFor(period, now));
      expect(localHour(occurredAt)).toBe(expected[period]);
      expect(occurredAt.getUTCMinutes()).toBe(0);
      expect(now.getTime() - occurredAt.getTime()).toBeGreaterThanOrEqual(0);
      expect(now.getTime() - occurredAt.getTime()).toBeLessThan(24 * 3600 * 1000);
    }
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

describe("backend accounts", () => {
  it("derives stable, valid credentials per slot from the secret", () => {
    const a = credentialsFor(3, "secret");
    expect(credentialsFor(3, "secret")).toEqual(a);
    expect(credentialsFor(4, "secret").phone).not.toBe(a.phone);
    expect(credentialsFor(3, "other").password).not.toBe(a.password);
    expect(a.phone).toMatch(/^\+?[0-9]{8,15}$/);
    expect(a.real_pin).toMatch(/^\d{4}$/);
    expect(a.duress_pin).toMatch(/^\d{4}$/);
    expect(a.duress_pin).not.toBe(a.real_pin);
    expect(a.password.length).toBeGreaterThanOrEqual(8);
  });

  it("spreads visitors over the pool without needing an IP", () => {
    const slot = pickSlot(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }));
    expect(slot).toBe(pickSlot(new Headers({ "x-forwarded-for": "203.0.113.9" })));
    expect(slot).toBeGreaterThanOrEqual(0);
    expect(slot).toBeLessThan(10);
    expect(pickSlot(new Headers())).toBeGreaterThanOrEqual(0);
  });
});
