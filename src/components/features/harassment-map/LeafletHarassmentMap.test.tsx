import { act, render, screen } from "@testing-library/react";
import type L from "leaflet";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bandStyles } from "@/components/features/harassment-map/bands";
import LeafletHarassmentMap from "@/components/features/harassment-map/LeafletHarassmentMap";
import {
  MAP_MAX_ZOOM,
  REGION_NOTICE_ZOOM,
} from "@/components/features/harassment-map/mapConfig";
import { ALL_FILTERS, selectAggregatedAreas } from "@/lib/api/harassment";
import { ar } from "@/messages/ar";

const leaflet = vi.hoisted(() => ({
  container: {} as Record<string, unknown>,
  tiles: {} as Record<string, unknown>,
  markers: [] as { position: [number, number]; icon: L.DivIcon }[],
  zoomHandlers: {} as Record<string, () => void>,
  zoom: 5,
}));

vi.mock("react-leaflet", () => ({
  MapContainer: ({
    children,
    ...props
  }: { children: ReactNode } & Record<string, unknown>) => {
    leaflet.container = props;
    return <div>{children}</div>;
  },
  TileLayer: (props: Record<string, unknown>) => {
    leaflet.tiles = props;
    return null;
  },
  Marker: (props: { position: [number, number]; icon: L.DivIcon }) => {
    leaflet.markers.push(props);
    return null;
  },
  GeoJSON: () => null,
  Popup: () => null,
  Tooltip: () => null,
  useMap: () => ({
    flyTo: vi.fn(),
    invalidateSize: vi.fn(),
    scrollWheelZoom: { enable: vi.fn(), disable: vi.fn() },
  }),
  useMapEvents: (handlers: Record<string, () => void>) => {
    leaflet.zoomHandlers = handlers;
    return { getZoom: () => leaflet.zoom };
  },
}));

const t = ar.harassmentMap.live;
const areas = selectAggregatedAreas(ALL_FILTERS);

function renderMap() {
  return render(
    <LeafletHarassmentMap
      areas={areas}
      selectedId={null}
      onSelect={() => {}}
      describe={(area) => area.name}
      t={t}
    />,
  );
}

function zoomTo(zoom: number) {
  leaflet.zoom = zoom;
  act(() => leaflet.zoomHandlers.zoomend());
}

beforeEach(() => {
  leaflet.markers = [];
  leaflet.zoom = 5;
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise(() => {})),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe("LeafletHarassmentMap", () => {
  it("allows street-level zoom with matching tile layer options", () => {
    renderMap();
    expect(leaflet.container.maxZoom).toBe(MAP_MAX_ZOOM);
    expect(leaflet.tiles).toMatchObject({
      url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      maxZoom: 19,
      maxNativeZoom: 19,
      keepBuffer: 4,
    });
    expect(String(leaflet.tiles.attribution)).toContain(
      "OpenStreetMap</a> contributors",
    );
  });

  it("shows the region-level notice only when zoomed in past city level", () => {
    renderMap();
    expect(screen.queryByText(t.regionZoomNotice)).toBeNull();

    zoomTo(REGION_NOTICE_ZOOM + 1);
    expect(screen.getByRole("status").textContent).toBe(t.regionZoomNotice);

    zoomTo(REGION_NOTICE_ZOOM);
    expect(screen.queryByText(t.regionZoomNotice)).toBeNull();
  });

  it("keeps markers at region centroids with band-sized pixel icons at any zoom", () => {
    renderMap();
    zoomTo(MAP_MAX_ZOOM);
    const rendered = leaflet.markers.slice(-areas.length);
    expect(rendered).toHaveLength(areas.length);
    rendered.forEach((marker, index) => {
      const area = areas[index];
      expect(marker.position).toEqual([area.lat, area.lng]);
      expect(marker.icon.options.iconSize).toEqual([44, 44]);
      expect(String(marker.icon.options.html)).toContain(
        bandStyles[area.band].size,
      );
    });
  });
});
