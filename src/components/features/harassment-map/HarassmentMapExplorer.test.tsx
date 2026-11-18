import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { HarassmentLiveMapProps } from "@/components/features/harassment-map/HarassmentLiveMap";
import { MapFullscreenButton } from "@/components/ui/MapFullscreenButton";
import { reportBands } from "@/data/harassment";
import { getCells } from "@/lib/api/harassment";
import { ar } from "@/messages/ar";

const mounts = vi.hoisted(() => ({ count: 0 }));
const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));

// Stand-in for the MapLibre map: counts mounts so we can prove toggling never remounts it.
vi.mock("@/components/features/harassment-map/HarassmentLiveMap", () => ({
  default: function MockMap({
    cells,
    selectedId,
    onSelect,
    onPlaceReport,
    t,
    fullscreen = false,
    onToggleFullscreen,
  }: HarassmentLiveMapProps) {
    const [mountId] = useState(() => ++mounts.count);
    return (
      <div data-testid="live-map" data-mount={mountId}>
        {cells.map((cell) => (
          <button
            key={cell.cellId}
            type="button"
            data-cell=""
            aria-pressed={cell.cellId === selectedId}
            onClick={() => onSelect(cell.cellId)}
          >
            {cell.cellId}
          </button>
        ))}
        <button
          type="button"
          onClick={() =>
            onPlaceReport?.({ cellId: "pin", lat: 33.5, lng: -7.6 })
          }
        >
          place-pin
        </button>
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
const periodLabel = new RegExp(t.filters.period);
const cellButtons = (map: HTMLElement) => [
  ...map.querySelectorAll<HTMLButtonElement>("[data-cell]"),
];

async function renderExplorer() {
  vi.resetModules();
  const { HarassmentMapExplorer } =
    await import("@/components/features/harassment-map/HarassmentMapExplorer");
  const { getHarassmentCategories, getHarassmentPeriods } =
    await import("@/lib/api/harassment");
  const [categories, periods, cells] = await Promise.all([
    getHarassmentCategories("ar"),
    getHarassmentPeriods("ar"),
    getCells(),
  ]);
  const user = userEvent.setup();
  render(
    <HarassmentMapExplorer
      initialCells={cells}
      categories={categories}
      periods={periods}
      bands={reportBands}
      cityNames={{}}
      t={t}
      mapLabels={ar.mapView}
      quickExit={{ label: ar.common.quickExit, hint: ar.common.quickExitHint }}
    />,
  );
  await user.click(screen.getByRole("button", { name: t.live.load }));
  await screen.findByTestId("live-map");
  return { user, periods };
}

const toggleButton = () =>
  screen
    .getAllByRole("button", { name: /ملء الشاشة/ })
    .find((button) => button.hasAttribute("aria-pressed"))!;

afterEach(() => {
  document.body.style.overflow = "";
  router.push.mockClear();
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
    const map = screen.getByTestId("live-map");
    const area = cellButtons(map)[0];
    const areaName = area.textContent!;
    await user.click(area);
    const mountId = map.dataset.mount;

    await user.click(screen.getByRole("button", { name: fsT.enter }));
    expect(screen.getByTestId("live-map").dataset.mount).toBe(mountId);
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
    expect(screen.getByTestId("live-map").dataset.mount).toBe(mountId);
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
    expect(screen.queryByTestId("live-map")).toBeNull();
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

describe("HarassmentMapExplorer report hand-off", { timeout: 20_000 }, () => {
  it("opens the wizard on a selected area with only its snapped cell, kept in memory", async () => {
    const { user } = await renderExplorer();
    const [first] = cellButtons(screen.getByTestId("live-map"));
    await user.click(first);
    await user.click(screen.getByRole("button", { name: t.detail.reportHere }));

    expect(router.push).// Locale-free path, prefixed with the active (default) locale.
    toHaveBeenCalledWith("/ar/map/report");
    const { peekReportDraft } =
      await import("@/components/features/harassment-map/reportDraft");
    expect(peekReportDraft()?.position.cellId).toBe(first.textContent);
  });

  it("leaves full screen and opens the wizard when a pin is placed", async () => {
    const { user } = await renderExplorer();
    await user.click(screen.getByRole("button", { name: fsT.enter }));
    await user.click(screen.getByRole("button", { name: "place-pin" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");
    expect(router.push).// Locale-free path, prefixed with the active (default) locale.
    toHaveBeenCalledWith("/ar/map/report");
    const { peekReportDraft } =
      await import("@/components/features/harassment-map/reportDraft");
    expect(peekReportDraft()?.position).toEqual({
      cellId: "pin",
      lat: 33.5,
      lng: -7.6,
    });
  });
});
