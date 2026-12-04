import { describe, expect, it } from "vitest";
import { snapshotEntries } from "@/lib/api/services/snapshot";
import { directoryEntriesToServices, publicCellsToCells, type DirectoryEntry, type PublicCell } from "@/lib/server/mappers";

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
describe("directoryEntriesToServices", () => {
  const entry = (overrides: Partial<DirectoryEntry>): DirectoryEntry => ({
    id: "khouribga-hopital",
    category: "hospital",
    name: "Hôpital provincial Hassan II de Khouribga",
    province: "Khouribga",
    city: "Khouribga",
    address: null,
    phones: ["0662125695", "0523562249"],
    email: null,
    website: null,
    latitude: 32.8856,
    longitude: -6.9088,
    ...overrides,
  });

  it("maps a province entry to a local, official service with every phone number", () => {
    const [service] = directoryEntriesToServices([entry({})], "fr");
    expect(service).toMatchObject({
      id: "dir-khouribga-hopital",
      type: "hospital",
      scope: "local",
      region: "beni-mellal-khenifra",
      city: "khouribga",
      sourceType: "official_source",
      action: { kind: "call", phone: "0662125695" },
      phones: ["0662125695", "0523562249"],
    });
    expect(service.locationLabel).toBeUndefined();
  });

  it("shows the commune when it is not the province's own town", () => {
    const [service] = directoryEntriesToServices(
      [entry({ category: "gendarmerie", name: "Gendarmerie - Bejaad", city: "Bejaad", phones: ["0523414002"] })],
      "en",
    );
    expect(service.locationLabel).toBe("Bejaad");
    expect(service.type).toBe("gendarmerie");
  });

  it("keeps national entries (emergency numbers, complaints portal) without region and with localized names", () => {
    const services = directoryEntriesToServices(
      [
        entry({ id: "n-police", category: "police", name: "Police secours", province: null, city: null, phones: ["19"], latitude: null, longitude: null }),
        entry({ id: "n-portal", category: "online_portal", name: "Chikaya", province: null, city: null, phones: [], website: "www.chikaya.ma", latitude: null, longitude: null }),
      ],
      "en",
    );
    expect(services.map((s) => [s.scope, s.region, s.city, s.name])).toEqual([
      ["national", "", "", "Police — national emergency number"],
      ["national", "", "", "Chikaya.ma — national complaints portal"],
    ]);
    expect(services[1].action).toEqual({ kind: "link", url: "https://www.chikaya.ma", label: "www.chikaya.ma" });
  });

  it("skips unknown categories and entries with nothing to call or open", () => {
    expect(
      directoryEntriesToServices([entry({ category: "mystery" }), entry({ phones: [], website: null })], "fr"),
    ).toEqual([]);
  });

  it("serves the bundled snapshot of the real directory: no placeholder number, no demo name", () => {
    const entries = snapshotEntries();
    expect(entries).toHaveLength(107);
    for (const item of entries) {
      expect(item.name.toLowerCase()).not.toContain("démo");
      for (const phone of item.phones) expect(phone).toMatch(/^(0[5-7]\d{8}|19|177)$/);
    }
    const services = directoryEntriesToServices(entries, "ar");
    expect(services).toHaveLength(entries.length);
    expect(new Set(services.map((s) => s.city))).toEqual(
      new Set(["", "beni-mellal", "fkih-ben-salah", "khouribga", "khenifra", "azilal"]),
    );
  });
});
