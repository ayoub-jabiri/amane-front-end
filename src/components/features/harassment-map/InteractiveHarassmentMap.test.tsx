import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ALL_FILTERS, selectAggregatedAreas } from "@/lib/api/harassment";
import { ar } from "@/messages/ar";

const state = vi.hoisted(() => ({ shouldThrow: false }));

vi.mock("@/components/features/harassment-map/LeafletHarassmentMap", () => ({
  default: ({ areas }: { areas: unknown[] }) => {
    if (state.shouldThrow) throw new Error("map crashed");
    return <div data-testid="leaflet-map">{areas.length} markers</div>;
  },
}));

const t = ar.harassmentMap;
const areas = selectAggregatedAreas(ALL_FILTERS);

// Fresh module per test so the in-memory consent choice doesn't leak between cases.
async function renderMap() {
  vi.resetModules();
  const { InteractiveHarassmentMap } =
    await import("@/components/features/harassment-map/InteractiveHarassmentMap");
  return render(
    <InteractiveHarassmentMap
      areas={areas}
      selectedId={null}
      onSelect={() => {}}
      describe={(area) => area.name}
      fallback={<p>schematic</p>}
      t={t}
    />,
  );
}

describe("InteractiveHarassmentMap", () => {
  it("loads nothing from third parties until the visitor consents", async () => {
    await renderMap();
    expect(screen.queryByTestId("leaflet-map")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: t.live.load }));
    expect((await screen.findByTestId("leaflet-map")).textContent).toContain(
      `${areas.length} markers`,
    );
  });

  it("lets the visitor choose the schematic map instead", async () => {
    await renderMap();
    await userEvent.click(
      screen.getByRole("button", { name: t.live.useSimple }),
    );
    expect(screen.getByText("schematic")).toBeTruthy();
    expect(screen.queryByTestId("leaflet-map")).toBeNull();
  });

  it("falls back to the schematic map instead of crashing when the map fails", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    state.shouldThrow = true;
    try {
      await renderMap();
      await userEvent.click(screen.getByRole("button", { name: t.live.load }));
      expect((await screen.findByRole("alert")).textContent).toContain(
        t.live.error,
      );
      expect(screen.getByText("schematic")).toBeTruthy();
    } finally {
      state.shouldThrow = false;
      consoleError.mockRestore();
    }
  });
});
