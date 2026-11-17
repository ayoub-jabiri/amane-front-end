import { describe, expect, it } from "vitest";
import { CELL_LAT_SIZE, CELL_LNG_SIZE, snapToCell } from "@/lib/geo/snapToCell";

describe("snapToCell", () => {
  it("maps nearby points to the same cell centre", () => {
    const a = snapToCell(33.59512, -7.61871);
    const b = snapToCell(33.59519, -7.61879);
    expect(b).toEqual(a);
  });

  it("never returns the exact input position", () => {
    const lat = 33.595123;
    const lng = -7.618714;
    const cell = snapToCell(lat, lng);
    expect(cell.lat).not.toBe(lat);
    expect(cell.lng).not.toBe(lng);
    expect(Math.abs(cell.lat - lat)).toBeLessThanOrEqual(CELL_LAT_SIZE / 2);
    expect(Math.abs(cell.lng - lng)).toBeLessThanOrEqual(CELL_LNG_SIZE / 2);
  });

  it("is stable when re-snapping a cell centre", () => {
    const cell = snapToCell(34.0209, -6.8416);
    expect(snapToCell(cell.lat, cell.lng)).toEqual(cell);
  });

  it("separates points one cell apart", () => {
    const a = snapToCell(31.6295, -7.9811);
    const b = snapToCell(31.6295 + CELL_LAT_SIZE, -7.9811);
    expect(b.cellId).not.toBe(a.cellId);
  });
});
