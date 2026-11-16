import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LeafletHarassmentMapProps } from "@/components/features/harassment-map/LeafletHarassmentMap";
import { MapFullscreenButton } from "@/components/ui/MapFullscreenButton";
import { reportBands } from "@/data/harassment";
import { ALL_FILTERS, selectAggregatedAreas } from "@/lib/api/harassment";
import { ar } from "@/messages/ar";

const mounts = vi.hoisted(() => ({ count: 0 }));

// Stand-in for the Leaflet map: counts mounts so we can prove toggling never remounts it.
vi.mock("@/components/features/harassment-map/LeafletHarassmentMap", () => ({
  default: function MockMap({
    areas,
    selectedId,
    onSelect,
    t,
    fullscreen = false,
    onToggleFullscreen,
  }: LeafletHarassmentMapProps) {
    const [mountId] = useState(() => ++mounts.count);
    return (
      <div data-testid="leaflet-map" data-mount={mountId}>
        {areas.map((area) => (
          <button
            key={area.regionId}
            type="button"
            aria-pressed={area.regionId === selectedId}
            onClick={() => onSelect(area.regionId)}
          >
            {area.name}
          </button>
        ))}
        {onToggleFullscreen ? (
          <MapFullscreenButton
            active={fullscreen}
            onToggle={onToggleFullscreen}
            labels={t.fullscreen}
          />
        ) : null}
      </div>
    );
  },
}));

const t = ar.harassmentMap;
const fsT = t.live.fullscreen;
const areas = selectAggregatedAreas(ALL_FILTERS);
const periodLabel = new RegExp(t.filters.period);

async function renderExplorer() {
  vi.resetModules();
  const { HarassmentMapExplorer } =
    await import("@/components/features/harassment-map/HarassmentMapExplorer");
  const { getHarassmentCategories, getHarassmentPeriods } =
    await import("@/lib/api/harassment");
  const [categories, periods] = await Promise.all([
    getHarassmentCategories(),
    getHarassmentPeriods(),
  ]);
  const user = userEvent.setup();
  render(
    <HarassmentMapExplorer
      initialAreas={areas}
      categories={categories}
      periods={periods}
      bands={reportBands}
      t={t}
      quickExit={{ label: ar.common.quickExit, hint: ar.common.quickExitHint }}
    />,
  );
  await user.click(screen.getByRole("button", { name: t.live.load }));
  await screen.findByTestId("leaflet-map");
  return { user, periods };
}

const toggleButton = () =>
  screen
    .getAllByRole("button", { name: /ملء الشاشة/ })
    .find((button) => button.hasAttribute("aria-pressed"))!;

afterEach(() => {
  document.body.style.overflow = "";
});

// Each case re-imports the explorer's module graph, which is slow on a cold, busy runner.
describe("HarassmentMapExplorer full screen", { timeout: 20_000 }, () => {
  it("opens as a focused modal dialog and locks page scroll", async () => {
    const { user } = await renderExplorer();
    const toggle = screen.getByRole("button", { name: fsT.enter });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");

    await user.click(toggle);

    const dialog = screen.getByRole("dialog", { name: fsT.dialogLabel });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");
    expect(toggleButton().getAttribute("aria-pressed")).toBe("true");
    expect(toggleButton().getAttribute("aria-label")).toBe(fsT.exit);
    expect(screen.getByText(fsT.opened)).toBeTruthy();
    // Quick exit stays reachable above the overlay.
    expect(
      within(dialog).getByRole("button", {
        name: new RegExp(ar.common.quickExit),
      }),
    ).toBeTruthy();
  });

  it("closes on Escape, restores scroll and returns focus to the toggle", async () => {
    document.body.style.overflow = "clip";
    const { user } = await renderExplorer();
    await user.click(screen.getByRole("button", { name: fsT.enter }));

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("clip");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: fsT.enter }),
    );
    expect(screen.getByText(fsT.closed)).toBeTruthy();
  });

  it("closes with the exit button and keeps focus inside while open", async () => {
    const { user } = await renderExplorer();
    await user.click(screen.getByRole("button", { name: fsT.enter }));
    const dialog = screen.getByRole("dialog");

    for (let i = 0; i < 25; i++) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }

    const exitButton = within(dialog)
      .getAllByRole("button", { name: fsT.exit })
      .find((button) => !button.hasAttribute("aria-pressed"))!;
    await user.click(exitButton);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: fsT.enter }),
    );
  });

  it("preserves filters, the selected area and the same map instance", async () => {
    const { user, periods } = await renderExplorer();
    await user.selectOptions(screen.getByLabelText(periodLabel), periods[0].id);
    await waitFor(() =>
      expect(screen.queryByText(t.states.loading)).toBeNull(),
    );
    const map = screen.getByTestId("leaflet-map");
    const area = within(map).getAllByRole("button")[0];
    const areaName = area.textContent!;
    await user.click(area);
    const mountId = map.dataset.mount;

    await user.click(screen.getByRole("button", { name: fsT.enter }));
    expect(screen.getByTestId("leaflet-map").dataset.mount).toBe(mountId);
    expect(
      screen
        .getByRole("button", { name: areaName })
        .getAttribute("aria-pressed"),
    ).toBe("true");

    // Filters stay usable from the full-screen panel.
    await user.click(screen.getByRole("button", { name: fsT.filters }));
    expect(
      (screen.getByLabelText(periodLabel) as HTMLSelectElement).value,
    ).toBe(periods[0].id);
    // Escape closes the filters panel before leaving full screen.
    await user.keyboard("{Escape}");
    expect(screen.queryByLabelText(periodLabel)).toBeNull();
    expect(screen.getByRole("dialog")).toBeTruthy();

    await user.keyboard("{Escape}");
    expect(screen.getByTestId("leaflet-map").dataset.mount).toBe(mountId);
    expect(
      (screen.getByLabelText(periodLabel) as HTMLSelectElement).value,
    ).toBe(periods[0].id);
    expect(
      screen
        .getByRole("button", { name: areaName })
        .getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("keeps the list view one tap away", async () => {
    const { user } = await renderExplorer();
    await user.click(screen.getByRole("button", { name: fsT.enter }));
    await user.click(screen.getByRole("button", { name: fsT.showList }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByTestId("leaflet-map")).toBeNull();
    expect(
      screen
        .getByRole("button", { name: t.view.list })
        .getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("never asks for the visitor's location when entering full screen", async () => {
    const getCurrentPosition = vi.fn();
    const watchPosition = vi.fn();
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition, watchPosition },
    });
    try {
      const { user } = await renderExplorer();
      await user.click(screen.getByRole("button", { name: fsT.enter }));
      await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
      expect(getCurrentPosition).not.toHaveBeenCalled();
      expect(watchPosition).not.toHaveBeenCalled();
    } finally {
      Reflect.deleteProperty(navigator, "geolocation");
    }
  });
});
