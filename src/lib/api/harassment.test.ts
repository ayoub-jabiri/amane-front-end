import { beforeEach, describe, expect, it } from "vitest";
import { reportBands, seedHarassmentReports } from "@/data/harassment";
import { mainNav } from "@/data/navigation";
import {
  ALL_FILTERS,
  cellsInBounds,
  cellsPath,
  flagCell,
  getCells,
  getHarassmentSummary,
  inBounds,
  needsViewRequest,
  resetHarassmentSession,
  selectCells,
  snapBounds,
  submitReport,
} from "@/lib/api/harassment";
import { ApiError } from "@/lib/api/errors";
import { MIN_PUBLISH_REPORTS, REPORT_RATE_LIMIT } from "@/lib/constants";
import { snapToCell } from "@/lib/geo/snapToCell";
import type { HarassmentReport, HarassmentReportInput } from "@/types";

const CELL_KEYS = [
  "band",
  "cellId",
  "centerLat",
  "centerLng",
  "cityId",
  "label",
  "periods",
  "topCategories",
];

function report(
  overrides: Partial<HarassmentReport> & { cellId: string },
): HarassmentReport {
  return {
    id: Math.random().toString(36),
    lat: 33.5,
    lng: -7.6,
    category: "verbal",
    period: "evening",
    createdWeek: "2026-W40",
    status: "published",
    ...overrides,
  };
}

const publishedCount = (cellId: string) =>
  seedHarassmentReports.filter(
    (item) => item.cellId === cellId && item.status === "published",
  ).length;

const validInput = (): HarassmentReportInput => ({
  position: snapToCell(33.5951, -7.6187),
  category: "verbal",
  period: "evening",
  consent: true,
});

beforeEach(() => resetHarassmentSession());

describe("getCells — privacy invariants", () => {
  it("never returns a cell with fewer published reports than the minimum", async () => {
    const cells = await getCells();
    expect(cells.length).toBeGreaterThan(0);
    for (const cell of cells)
      expect(publishedCount(cell.cellId)).toBeGreaterThanOrEqual(
        MIN_PUBLISH_REPORTS,
      );
    // The seed deliberately includes sub-threshold cells, so suppression is exercised.
    const seededCells = new Set(seedHarassmentReports.map((r) => r.cellId));
    expect(cells.length).toBeLessThan(seededCells.size);
  });

  it("returns bands and rankings only — no counts, report ids or dates", async () => {
    for (const cell of await getCells()) {
      expect(
        Object.keys(cell)
          .filter((key) => key !== "label" || cell.label !== undefined)
          .sort(),
      ).toEqual(
        CELL_KEYS.filter((key) => key !== "label" || cell.label !== undefined),
      );
      expect(reportBands).toContain(cell.band);
      expect(cell.topCategories.length).toBeLessThanOrEqual(3);
    }
  });

  it("ignores pending and hidden reports when applying the threshold", () => {
    const cellId = "1_1";
    const reports = [
      report({ cellId, status: "pending" }),
      report({ cellId, status: "hidden" }),
    ];
    expect(selectCells(reports)).toEqual([]);
    expect(selectCells([...reports, report({ cellId })])).toHaveLength(1);
  });

  it("applies the filters before the threshold", () => {
    const cellId = "1_1";
    const reports = [report({ cellId, category: "following" })];
    expect(selectCells(reports, ALL_FILTERS)).toHaveLength(1);
    expect(
      selectCells(reports, { ...ALL_FILTERS, category: "verbal" }),
    ).toEqual([]);
  });

  it("labels a cell with one or two reports with the lowest band", () => {
    const cellId = "1_1";
    expect(selectCells([report({ cellId })])[0].band).toBe("1-2");
    expect(selectCells([report({ cellId }), report({ cellId })])[0].band).toBe("1-2");
    expect(selectCells([1, 2, 3].map(() => report({ cellId })))[0].band).toBe("3-5");
  });

  it("limits results to the requested bounds", async () => {
    const all = await getCells();
    const [first] = all;
    const bounds = {
      south: first.centerLat - 0.0001,
      north: first.centerLat + 0.0001,
      west: first.centerLng - 0.0001,
      east: first.centerLng + 0.0001,
    };
    expect((await getCells(bounds)).map((cell) => cell.cellId)).toEqual([
      first.cellId,
    ]);
  });

  it("summarises without exposing counts", async () => {
    const summary = await getHarassmentSummary();
    expect(summary.bands).toEqual(reportBands);
    expect(summary.minimumReports).toBe(MIN_PUBLISH_REPORTS);
    expect(summary.citiesRepresented).toBeGreaterThan(0);
  });
});

describe("submitReport", { timeout: 10_000 }, () => {
  it("keeps new reports pending, so the public cells don't change", async () => {
    const before = await getCells();
    const input = validInput();
    for (let i = 0; i < REPORT_RATE_LIMIT; i++)
      await expect(submitReport(input)).resolves.toEqual({ status: "pending" });
    expect(await getCells()).toEqual(before);
  });

  it("requires explicit consent", async () => {
    await expect(
      submitReport({ ...validInput(), consent: false }),
    ).rejects.toThrow("consent-required");
  });

  it("rejects positions outside Morocco", async () => {
    await expect(
      submitReport({
        ...validInput(),
        position: { cellId: "x", lat: 48.85, lng: 2.35 },
      }),
    ).rejects.toThrow("position");
  });

  it("reports the first invalid field as an `invalid` ApiError", async () => {
    const error = await submitReport({
      ...validInput(),
      category: "unknown" as never,
      period: "unknown" as never,
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: "invalid", status: 422, message: "category" });
  });

  it("rate-limits bursts of submissions", async () => {
    const input = validInput();
    for (let i = 0; i < REPORT_RATE_LIMIT; i++) await submitReport(input);
    await expect(submitReport(input)).rejects.toMatchObject({ kind: "rateLimited", status: 429 });
  });
});

describe("flagCell", () => {
  it("acknowledges a flag once per session", async () => {
    await expect(flagCell("1_1")).resolves.toEqual({ status: "received" });
    await expect(flagCell("1_1")).resolves.toEqual({
      status: "already-flagged",
    });
  });
});

describe("navigation", () => {
  it("links the map from the shared nav used by the header, mobile menu and footer", () => {
    expect(mainNav.map((item) => item.href)).toContain("/map");
  });
});

describe("view bounds helpers", () => {
  const view = { south: 33.5731, west: -7.6512, north: 33.6012, east: -7.5898 };

  it("inBounds keeps cells whose centre is inside, edges included", async () => {
    const cells = await getCells();
    const [first] = cells;
    const box = { south: first.centerLat, north: first.centerLat, west: first.centerLng, east: first.centerLng };
    expect(inBounds(first, box)).toBe(true);
    expect(inBounds(first, { ...box, south: box.south + 0.001, north: box.north + 0.001 })).toBe(false);
    expect(cellsInBounds(cells, box).map((cell) => cell.cellId)).toContain(first.cellId);
    expect(cellsInBounds(cells, { south: 0, west: 0, north: 1, east: 1 })).toEqual([]);
  });

  it("snaps outward to the 0.05° grid, idempotently, so near-identical views share a URL", () => {
    const snapped = snapBounds(view);
    expect(snapped).toEqual({ south: 33.55, west: -7.7, north: 33.65, east: -7.55 });
    expect(snapBounds(snapped)).toEqual(snapped);
    expect(snapBounds({ south: 33.58, west: -7.66, north: 33.61, east: -7.59 })).toEqual(snapped);
    expect(cellsPath(snapBounds({ ...view, north: 33.6013 }), ALL_FILTERS)).toBe(cellsPath(snapped, ALL_FILTERS));
    expect(cellsPath(snapped, ALL_FILTERS)).toBe(
      "/harassment/cells?south=33.5500&west=-7.7000&north=33.6500&east=-7.5500",
    );
  });

  it("only asks for views small enough for the backend to answer with the view itself", () => {
    expect(needsViewRequest(snapBounds(view))).toBe(true);
    expect(needsViewRequest({ south: 27, west: -13, north: 36, east: -1 })).toBe(false);
    expect(needsViewRequest({ south: 33.5, west: -7.8, north: 34, east: -7.3 })).toBe(false);
  });
});
