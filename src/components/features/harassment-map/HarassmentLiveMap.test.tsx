import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import HarassmentLiveMap from "@/components/features/harassment-map/HarassmentLiveMap";
import { snapToCell } from "@/lib/geo/snapToCell";
import { ar } from "@/messages/ar";
import type { HarassmentCell } from "@/types";

type Handler = (event: unknown) => void;
const map = vi.hoisted(() => ({ props: {} as Record<string, unknown> }));

// WebGL can't run in jsdom: the map shell exposes its handlers, sources render their features.
vi.mock("@/components/features/harassment-map/MapView", () => ({
  MapView: ({ children, ...props }: { children: ReactNode }) => {
    map.props = props;
    return <div data-testid="map">{children}</div>;
  },
}));

vi.mock("react-map-gl/maplibre", () => ({
  Source: ({
    id,
    data,
    children,
  }: {
    id: string;
    data: { features?: { properties?: { count?: number } }[] };
    children: ReactNode;
  }) => (
    <div
      data-source={id}
      data-counts={(data.features ?? [])
        .map((feature) => feature.properties?.count)
        .join(",")}
    >
      {children}
    </div>
  ),
  Layer: () => null,
  Marker: ({ children }: { children?: ReactNode }) => (
    <div data-testid="marker">{children}</div>
  ),
  Popup: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  useMap: () => ({ current: null }),
}));

const t = ar.harassmentMap.live;

function cell(cellId: string, lat: number, lng: number): HarassmentCell {
  return {
    cellId,
    centerLat: lat,
    centerLng: lng,
    band: "3-5",
    categories: [],
    lastReportAt: "2025-01-01",
  } as unknown as HarassmentCell;
}

function camera(zoom: number, [south, west, north, east]: number[]) {
  return {
    getZoom: () => zoom,
    getBounds: () => ({
      getSouth: () => south,
      getWest: () => west,
      getNorth: () => north,
      getEast: () => east,
    }),
  };
}

function fire(name: string, event: unknown) {
  act(() => (map.props[name] as Handler)(event));
}

function renderMap(
  props: Partial<Parameters<typeof HarassmentLiveMap>[0]> = {},
) {
  const all = {
    cells: [cell("a", 33.5731, -7.5898), cell("b", 33.5741, -7.5888)],
    selectedId: null,
    onSelect: vi.fn(),
    describe: (c: HarassmentCell) => c.cellId,
    t,
    labels: ar.mapView,
    ...props,
  };
  render(<HarassmentLiveMap {...all} />);
  return all;
}

afterEach(() => {
  map.props = {};
});

describe("HarassmentLiveMap", () => {
  it("reports the visible bounds and shows the approximate notice only when zoomed in", () => {
    const onBoundsChange = vi.fn();
    renderMap({ onBoundsChange });
    expect(screen.queryByText(t.approximateNotice)).toBeNull();

    fire("onMoveEnd", { target: camera(17, [33.5, -7.7, 33.6, -7.5]) });
    expect(onBoundsChange).toHaveBeenCalledWith({
      south: 33.5,
      west: -7.7,
      north: 33.6,
      east: -7.5,
    });
    expect(screen.getByText(t.approximateNotice)).toBeTruthy();
  });

  it("clusters nearby cells when zoomed out and splits them at street zoom", () => {
    renderMap();
    const source = () =>
      document.querySelector<HTMLElement>('[data-source="amane-cells"]')!;
    fire("onMoveEnd", { target: camera(5, [20, -17, 36, -1]) });
    expect(source().dataset.counts).toBe("2");

    fire("onMoveEnd", { target: camera(19, [33.57, -7.59, 33.58, -7.58]) });
    expect(source().dataset.counts).toBe("1,1");
  });

  it("lets keyboard users select a visible cell", () => {
    const { onSelect } = renderMap();
    fire("onMoveEnd", { target: camera(19, [33.57, -7.59, 33.58, -7.58]) });
    act(() => screen.getByRole("button", { name: "a" }).click());
    expect(onSelect).toHaveBeenCalledWith("a");
  });

  it("shows the empty-view message when no cell is visible", () => {
    renderMap({ cells: [] });
    expect(screen.getByText(t.emptyView)).toBeTruthy();
  });

  it("hides the add button when reporting is not offered", () => {
    renderMap();
    expect(
      screen.queryByRole("button", { name: t.addReport.button }),
    ).toBeNull();
  });

  it("hands only the snapped cell to the parent after a right-click placement", async () => {
    const user = userEvent.setup();
    const onPlaceReport = vi.fn();
    const onPlacingChange = vi.fn();
    renderMap({ onPlaceReport, onPlacingChange });

    fire("onContextMenu", { lngLat: { lat: 33.58, lng: -7.6 } });
    expect(onPlacingChange).toHaveBeenLastCalledWith(true);
    fire("onClick", { lngLat: { lat: 33.5901, lng: -7.6102 } });
    await user.click(screen.getByRole("button", { name: t.addReport.confirm }));

    expect(onPlaceReport).toHaveBeenCalledWith(snapToCell(33.5901, -7.6102));
    expect(onPlacingChange).toHaveBeenLastCalledWith(false);
  });

  it("refuses a pin outside Morocco and keeps placing", async () => {
    const user = userEvent.setup();
    const onPlaceReport = vi.fn();
    renderMap({ onPlaceReport });

    await user.click(screen.getByRole("button", { name: t.addReport.button }));
    fire("onClick", { lngLat: { lat: 40.4168, lng: -3.7038 } });
    await user.click(screen.getByRole("button", { name: t.addReport.confirm }));

    expect(onPlaceReport).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe(t.addReport.outside);
  });
});
