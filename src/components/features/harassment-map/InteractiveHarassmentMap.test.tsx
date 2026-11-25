import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { HarassmentLiveMapProps } from "@/components/features/harassment-map/HarassmentLiveMap";
import { InteractiveHarassmentMap } from "@/components/features/harassment-map/InteractiveHarassmentMap";
import { selectCells } from "@/lib/api/harassment";
import { seedHarassmentReports } from "@/data/harassment";
import { ar } from "@/messages/ar";

const state = vi.hoisted(() => ({ shouldThrow: false }));

vi.mock("@/components/features/harassment-map/HarassmentLiveMap", () => ({
  default: ({ cells }: HarassmentLiveMapProps) => {
    if (state.shouldThrow) throw new Error("map crashed");
    return <div data-testid="live-map">{cells.length} markers</div>;
  },
}));

const t = ar.harassmentMap;
const cells = selectCells(seedHarassmentReports);

function renderMap() {
  return render(
    <InteractiveHarassmentMap
      cells={cells}
      selectedId={null}
      onSelect={() => {}}
      describe={(cell) => cell.cellId}
      t={t}
      labels={ar.mapView}
    />,
  );
}

describe("InteractiveHarassmentMap", () => {
  it("loads the interactive map straight away", async () => {
    renderMap();
    expect((await screen.findByTestId("live-map")).textContent).toContain(
      `${cells.length} markers`,
    );
  });

  it("shows an error with a retry instead of crashing when the map fails", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    state.shouldThrow = true;
    try {
      renderMap();
      expect((await screen.findByRole("alert")).textContent).toContain(
        t.live.error,
      );
      state.shouldThrow = false;
      await userEvent.click(
        screen.getByRole("button", { name: t.states.retry }),
      );
      expect(await screen.findByTestId("live-map")).toBeTruthy();
    } finally {
      state.shouldThrow = false;
      consoleError.mockRestore();
    }
  });
});
