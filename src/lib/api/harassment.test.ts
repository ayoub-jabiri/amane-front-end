import { describe, expect, it } from "vitest";
import { harassmentAggregates, MIN_REPORTS_TO_DISPLAY, reportBands } from "@/data/harassment";
import { mainNav } from "@/data/navigation";
import {
  getAggregatedHarassmentAreas,
  getHarassmentSummary,
  selectAggregatedAreas,
  submitAnonymousHarassmentReport,
} from "@/lib/api/harassment";

const AREA_KEYS = ["band", "categories", "lat", "lng", "name", "regionId", "x", "y"];

describe("harassment map data layer — privacy invariants", () => {
  it("stores only coarse bands, never raw counts or sub-threshold cells", () => {
    for (const cells of Object.values(harassmentAggregates)) {
      for (const band of Object.values(cells)) {
        expect(reportBands).toContain(band);
      }
    }
    expect(MIN_REPORTS_TO_DISPLAY).toBe(5);
  });

  it("returns aggregate-only area objects (no counts, ids of reports, dates or narratives)", async () => {
    const areas = await getAggregatedHarassmentAreas();
    expect(areas.length).toBeGreaterThan(0);
    for (const area of areas) {
      expect(Object.keys(area).sort()).toEqual(AREA_KEYS);
      expect(reportBands).toContain(area.band);
      for (const category of area.categories) {
        expect(Object.keys(category).sort()).toEqual(["band", "id"]);
        expect(reportBands).toContain(category.band);
      }
    }
  });

  it("suppresses regions without enough reports", () => {
    const ids = selectAggregatedAreas({ category: "all", period: "all" }).map((area) => area.regionId);
    expect(ids).not.toContain("draa-tafilalet");
    expect(ids).not.toContain("dakhla-oued-ed-dahab");
  });

  it("never shows a filtered cell whose overall total for the period is hidden", () => {
    for (const cells of Object.values(harassmentAggregates)) {
      for (const key of Object.keys(cells)) {
        const period = key.split(":")[1];
        expect(cells[`all:${period}` as keyof typeof cells]).toBeDefined();
      }
    }
  });

  it("returns an empty list for filters with only suppressed data", () => {
    expect(selectAggregatedAreas({ category: "work-study", period: "last-3-months" })).toEqual([]);
  });

  it("filters by category and keeps only that category's band", () => {
    const areas = selectAggregatedAreas({ category: "verbal", period: "all" });
    expect(areas.length).toBeGreaterThan(0);
    for (const area of areas) expect(area.categories).toEqual([{ id: "verbal", band: area.band }]);
  });

  it("summarises without exposing counts", async () => {
    const summary = await getHarassmentSummary();
    expect(summary).toEqual({
      regionsRepresented: selectAggregatedAreas({ category: "all", period: "all" }).length,
      bands: reportBands,
      categoriesCovered: 4,
      minimumReports: 5,
    });
  });
});

describe("submitAnonymousHarassmentReport", () => {
  it("requires explicit consent", async () => {
    await expect(
      submitAnonymousHarassmentReport({ regionId: "oriental", categoryId: "verbal", consent: false }),
    ).rejects.toThrow("consent-required");
  });

  it("rejects unknown regions", async () => {
    await expect(
      submitAnonymousHarassmentReport({ regionId: "my-street", categoryId: "verbal", consent: true }),
    ).rejects.toThrow();
  });

  it("only simulates the submission", async () => {
    await expect(
      submitAnonymousHarassmentReport({ regionId: "oriental", categoryId: "verbal", consent: true }),
    ).resolves.toEqual({ status: "simulated" });
  });
});

describe("navigation", () => {
  it("links the map from the shared nav used by the header, mobile menu and footer", () => {
    expect(mainNav.map((item) => item.href)).toContain("/map");
  });
});
