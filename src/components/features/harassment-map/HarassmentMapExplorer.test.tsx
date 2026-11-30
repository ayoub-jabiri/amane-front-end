import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { HarassmentLiveMapProps } from "@/components/features/harassment-map/HarassmentLiveMap";
import { MapFullscreenButton } from "@/components/ui/MapFullscreenButton";
import { reportBands } from "@/data/harassment";
import { getCells } from "@/lib/api/harassment";
import { ar } from "@/messages/ar";
import type { HarassmentCell, HarassmentFilters, MapBounds } from "@/types";

const mounts = vi.hoisted(() => ({ count: 0 }));
const router = vi.hoisted(() => ({ push: vi.fn() }));
// Bounds the stand-in map reports when its "pan" button is pressed.
const pan = vi.hoisted(() => ({
  bounds: { south: 0, west: 0, north: 1, east: 1 },
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));

// Stand-in for the MapLibre map: counts mounts so we can prove toggling never remounts it.
vi.mock("@/components/features/harassment-map/HarassmentLiveMap", () => ({
  default: function MockMap({
    cells,
    selectedId,
    onSelect,
    onPlaceReport,
    onBoundsChange,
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
        <button type="button" onClick={() => onBoundsChange?.(pan.bounds)}>
          pan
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

type CellsCall = [
  MapBounds | null,
  HarassmentFilters,
  { signal?: AbortSignal } | undefined,
];

/** Renders the explorer with `getCells` replaced by a spy (the initial cells are the real demo ones). */
async function renderWithRequests() {
  vi.resetModules();
  const actual = await vi.importActual<typeof import("@/lib/api/harassment")>(
    "@/lib/api/harassment",
  );
  const spy = vi.fn<(...args: CellsCall) => Promise<HarassmentCell[]>>(
    async () => [],
  );
  vi.doMock("@/lib/api/harassment", () => ({ ...actual, getCells: spy }));
  // Same module instance as the explorer's, so `instanceof ApiError` holds.
  const { ApiError } = await import("@/lib/api/errors");
  const { HarassmentMapExplorer } =
    await import("@/components/features/harassment-map/HarassmentMapExplorer");
  const [categories, periods, cells] = await Promise.all([
    actual.getHarassmentCategories("ar"),
    actual.getHarassmentPeriods("ar"),
    actual.getCells(),
  ]);
  const view = render(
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
  await screen.findByTestId("live-map");
  const setPeriod = (id: string) =>
    fireEvent.change(screen.getByLabelText(periodLabel), {
      target: { value: id },
    });
  const panTo = (bounds: MapBounds) => {
    pan.bounds = bounds;
    fireEvent.click(screen.getByRole("button", { name: "pan" }));
  };
  return { spy, ApiError, cells, periods, setPeriod, panTo, ...view };
}

function deferred() {
  let resolve!: (cells: HarassmentCell[]) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<HarassmentCell[]>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const national = { south: 27, west: -13, north: 36, east: -1 };
/** A street-level view around `cell`, inside its city. */
const around = (cell: HarassmentCell, offset = 0) => ({
  south: cell.centerLat - 0.01 + offset,
  north: cell.centerLat + 0.01 + offset,
  west: cell.centerLng - 0.01,
  east: cell.centerLng + 0.01,
});

describe("HarassmentMapExplorer requests", { timeout: 20_000 }, () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.doUnmock("@/lib/api/harassment");
  });

  it("makes one request per filter change and none for a national pan or zoom", async () => {
    const { spy, periods, setPeriod, panTo } = await renderWithRequests();
    vi.useFakeTimers();

    setPeriod(periods[0].id);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0]).toBeNull();
    expect(spy.mock.calls[0][1]).toEqual({ category: "all", period: periods[0].id });

    panTo(national);
    panTo({ ...national, north: 35 });
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("filters the map by the view on the client", async () => {
    const { cells, panTo } = await renderWithRequests();
    const [first] = cells;
    panTo(around(first));
    const shown = cellButtons(screen.getByTestId("live-map")).map((b) => b.textContent);
    expect(shown).toContain(first.cellId);
    expect(shown.length).toBeLessThan(cells.length);
  });

  it("debounces and snaps zoomed-in views, skipping one already asked for", async () => {
    const { spy, cells, panTo } = await renderWithRequests();
    const [first] = cells;
    vi.useFakeTimers();

    panTo(around(first));
    panTo(around(first, 0.0001));
    await act(() => vi.advanceTimersByTimeAsync(299));
    expect(spy).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(spy).toHaveBeenCalledTimes(1);
    const [bounds] = spy.mock.calls[0];
    for (const value of Object.values(bounds!)) {
      expect(Math.abs(value * 20 - Math.round(value * 20))).toBeLessThan(1e-6);
    }

    // Same snapped view: no new request.
    panTo(around(first, 0.0002));
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(spy).toHaveBeenCalledTimes(1);

    panTo(around(first, 0.2));
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("aborts a superseded request and ignores its result", async () => {
    const { spy, cells, periods, setPeriod } = await renderWithRequests();
    const first = deferred();
    spy.mockImplementationOnce(() => first.promise).mockImplementationOnce(async () => []);

    setPeriod(periods[0].id);
    setPeriod(periods[1].id);
    expect(spy.mock.calls[0][2]?.signal?.aborted).toBe(true);
    expect(spy.mock.calls[1][2]?.signal?.aborted).toBe(false);

    await act(async () => first.resolve(cells));
    await waitFor(() => expect(screen.getByText(new RegExp(t.states.emptyTitle))).toBeTruthy());
    // The map stays on screen, without the superseded request's cells.
    expect(cellButtons(screen.getByTestId("live-map"))).toHaveLength(0);
  });

  it("aborts the pending request on unmount", async () => {
    const { spy, periods, setPeriod, unmount } = await renderWithRequests();
    spy.mockImplementationOnce(() => deferred().promise);
    setPeriod(periods[0].id);
    unmount();
    expect(spy.mock.calls[0][2]?.signal?.aborted).toBe(true);
  });

  it("shows a message for each kind of failure, never the raw error", async () => {
    const kinds = [
      { status: 429, retryAfter: 7, title: t.states.rateLimitedTitle, body: t.states.rateLimitedBody },
      { status: 503, title: t.states.connectionTitle, body: t.states.connectionBody },
      { status: "network", title: t.states.connectionTitle, body: t.states.connectionBody },
      { status: 500, title: t.states.errorTitle, body: t.states.errorBody },
    ] as const;
    for (const kind of kinds) {
      const { spy, ApiError, periods, setPeriod, unmount } = await renderWithRequests();
      spy.mockRejectedValueOnce(
        kind.status === "network"
          ? new TypeError("Failed to fetch")
          : new ApiError("Down at https://backend.example", kind.status, "retryAfter" in kind ? kind.retryAfter : undefined),
      );
      setPeriod(periods[0].id);

      expect((await screen.findByRole("alert")).textContent).toBe(kind.title);
      expect(screen.getByText(kind.body)).toBeTruthy();
      expect(document.body.textContent).not.toMatch(/https:|Failed to fetch/);
      const retry = screen.getByRole("button", { name: t.states.retry }) as HTMLButtonElement;
      if ("retryAfter" in kind) {
        expect(screen.getByText(t.states.rateLimitedWait.replace("{seconds}", "7"))).toBeTruthy();
        expect(retry.disabled).toBe(true);
      } else {
        expect(retry.disabled).toBe(false);
      }
      unmount();
      vi.doUnmock("@/lib/api/harassment");
    }
  });

  it("keeps the cells and shows a small notice when a zoomed-in view fails", async () => {
    const { spy, ApiError, cells, panTo } = await renderWithRequests();
    const [first] = cells;
    spy.mockRejectedValueOnce(new ApiError("down", 503)).mockResolvedValueOnce([]);
    vi.useFakeTimers();

    panTo(around(first));
    await act(() => vi.advanceTimersByTimeAsync(300));
    const notice = screen.getByRole("status");
    expect(notice.textContent).toContain(t.states.viewNotice);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(cellButtons(screen.getByTestId("live-map")).map((b) => b.textContent)).toContain(first.cellId);

    // The failed view is retried on the next pan, and a success clears the notice.
    panTo(around(first, 0.0001));
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(spy).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(t.states.viewNotice)).toBeNull();
  });
});