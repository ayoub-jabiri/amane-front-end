"use client";

import type { FeatureCollection, Point } from "geojson";
import { Loader2, LocateFixed, MapPinPlus, Search } from "lucide-react";
import { useMemo, useRef, useState, type FormEvent } from "react";
import {
  Layer,
  Marker,
  Popup,
  Source,
  type MapLayerMouseEvent,
  type MapLayerTouchEvent,
  type MapRef,
  type ViewStateChangeEvent,
} from "react-map-gl/maplibre";
import { MapFullscreenSync } from "@/components/features/harassment-map/MapFullscreenSync";
import { MapView } from "@/components/features/harassment-map/MapView";
import {
  APPROXIMATE_NOTICE_ZOOM,
  MAP_MAX_ZOOM,
  MOROCCO_VIEW,
} from "@/components/features/harassment-map/mapConfig";
import {
  ReportPin,
  type LatLng,
} from "@/components/features/harassment-map/ReportPin";
import { MapFullscreenButton } from "@/components/ui/MapFullscreenButton";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { clusterCells, type CellCluster } from "@/lib/geo/clusterCells";
import { isInsideMorocco } from "@/lib/geo/morocco";
import { snapToCell } from "@/lib/geo/snapToCell";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type {
  HarassmentCell,
  MapBounds,
  ReportBand,
  SnappedPosition,
} from "@/types";

// Search and "my location" stay at a coarse zoom; users can zoom further by hand.
const FLY_ZOOM = 9;
/** Placing a pin zooms in enough to choose a street. */
const PLACE_ZOOM = 16;
const LONG_PRESS_MS = 600;

const CLUSTER_LAYER = "amane-clusters";
const CELL_LAYER = "amane-cells";

/*
 * Same calm navy scale as `bandStyles` (bands.tsx): circles keep a constant pixel size at every
 * zoom, so deep zoom never implies a precise spot.
 */
const BAND_RADIUS: Record<ReportBand, number> = {
  "1-2": 7,
  "3-5": 10,
  "6-10": 14,
  "11+": 18,
};
const BAND_OPACITY: Record<ReportBand, number> = {
  "1-2": 0.2,
  "3-5": 0.35,
  "6-10": 0.6,
  "11+": 0.9,
};

interface ClusterProps {
  id: string;
  count: number;
  band: ReportBand;
  cellId: string;
  label: string;
  selected: boolean;
}

interface NominatimPlace {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
}

export interface HarassmentLiveMapProps {
  cells: HarassmentCell[];
  selectedId: string | null;
  onSelect: (cellId: string) => void;
  describe: (cell: HarassmentCell) => string;
  /** Called on load and after every pan/zoom with the visible area. */
  onBoundsChange?: (bounds: MapBounds) => void;
  /** Receives the snapped cell only — the exact pin position never leaves this component. */
  onPlaceReport?: (position: SnappedPosition) => void;
  /** Lets the parent hide overlays that would cover the placement controls. */
  onPlacingChange?: (placing: boolean) => void;
  t: Messages["harassmentMap"]["live"];
  labels: Messages["mapView"];
  fullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

type Camera = Pick<MapRef, "getBounds" | "getZoom">;

function toBounds(map: Camera): MapBounds {
  const bounds = map.getBounds();
  return {
    south: bounds.getSouth(),
    west: bounds.getWest(),
    north: bounds.getNorth(),
    east: bounds.getEast(),
  };
}

/**
 * MapLibre map of published cells over the cleaned OpenFreeMap style (see MapView). Search and
 * "my location" only move the camera locally — nothing is stored or sent to Amane.
 */
export default function HarassmentLiveMap({
  cells,
  selectedId,
  onSelect,
  describe,
  onBoundsChange,
  onPlaceReport,
  onPlacingChange,
  t,
  labels,
  fullscreen = false,
  onToggleFullscreen,
}: HarassmentLiveMapProps) {
  const locale = useLocale();
  const mapRef = useRef<MapRef>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NominatimPlace[]>([]);
  const [searchStatus, setSearchStatus] = useState<
    "idle" | "searching" | "empty" | "error"
  >("idle");
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const [pin, setPin] = useState<{
    coords: LatLng;
    label: string;
    open: boolean;
  } | null>(null);
  const [zoom, setZoom] = useState(MOROCCO_VIEW.zoom);
  const [center, setCenter] = useState<LatLng>([
    MOROCCO_VIEW.latitude,
    MOROCCO_VIEW.longitude,
  ]);
  const [draftPin, setDraftPin] = useState<LatLng | null>(null);
  const [placeError, setPlaceError] = useState(false);
  const [hovering, setHovering] = useState(false);
  const searchId = useRef(0);
  const longPress = useRef<number | null>(null);

  // Integer zoom keeps clusters stable during smooth zooming.
  const clusters = useMemo(
    () => clusterCells(cells, Math.floor(zoom)),
    [cells, zoom],
  );
  const clusterLabel = (cluster: CellCluster) =>
    cluster.cells.length === 1
      ? describe(cluster.cells[0])
      : `${cluster.cells.length} ${t.clusterSuffix}`;

  const features = useMemo<FeatureCollection<Point, ClusterProps>>(
    () => ({
      type: "FeatureCollection",
      features: clusters.map((cluster) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [cluster.lng, cluster.lat] },
        properties: {
          id: cluster.id,
          count: cluster.cells.length,
          band: cluster.band,
          cellId: cluster.cells[0].cellId,
          label:
            cluster.cells.length === 1 ? (cluster.cells[0].label ?? "") : "",
          selected:
            cluster.cells.length === 1 &&
            cluster.cells[0].cellId === selectedId,
        },
      })),
    }),
    [clusters, selectedId],
  );

  function handleView(map: Camera) {
    const bounds = toBounds(map);
    setZoom(map.getZoom());
    setCenter([
      (bounds.south + bounds.north) / 2,
      (bounds.west + bounds.east) / 2,
    ]);
    onBoundsChange?.(bounds);
  }

  function flyTo(coords: LatLng, targetZoom: number) {
    // MapLibre skips the animation when the visitor prefers reduced motion.
    mapRef.current?.flyTo({
      center: [coords[1], coords[0]],
      zoom: targetZoom,
      duration: 1500,
    });
  }

  function goTo(coords: LatLng, label: string) {
    setPin({ coords, label, open: true });
    flyTo(coords, FLY_ZOOM);
  }

  function zoomToCluster(cluster: CellCluster) {
    const lats = cluster.cells.map((cell) => cell.centerLat);
    const lngs = cluster.cells.map((cell) => cell.centerLng);
    mapRef.current?.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding: 80, maxZoom: Math.min(zoom + 3, MAP_MAX_ZOOM), duration: 800 },
    );
  }

  function activate(cluster: CellCluster) {
    if (cluster.cells.length === 1) onSelect(cluster.cells[0].cellId);
    else zoomToCluster(cluster);
  }

  function startPlacing(at: LatLng) {
    if (!onPlaceReport) return;
    setPlaceError(false);
    setDraftPin(at);
    onPlacingChange?.(true);
    if (zoom < PLACE_ZOOM - 2) flyTo(at, PLACE_ZOOM);
  }

  function movePin(at: LatLng) {
    setPlaceError(false);
    setDraftPin(at);
  }

  function confirmPlace() {
    if (!draftPin || !onPlaceReport) return;
    // Validate the raw point first; only an accepted point is snapped.
    if (!isInsideMorocco(draftPin[0], draftPin[1])) {
      setPlaceError(true);
      return;
    }
    const position = snapToCell(draftPin[0], draftPin[1]);
    cancelPlacing();
    onPlaceReport(position);
  }

  function cancelPlacing() {
    setDraftPin(null);
    setPlaceError(false);
    onPlacingChange?.(false);
  }

  function handleClick(event: MapLayerMouseEvent) {
    const at: LatLng = [event.lngLat.lat, event.lngLat.lng];
    if (draftPin) return movePin(at);
    const id = event.features?.[0]?.properties?.id;
    const cluster = clusters.find((item) => item.id === id);
    if (cluster) activate(cluster);
  }

  function clearLongPress() {
    if (longPress.current !== null) window.clearTimeout(longPress.current);
    longPress.current = null;
  }

  // Touch long-press starts a report, like right-click (contextmenu) does on desktop.
  function handleTouchStart(event: MapLayerTouchEvent) {
    clearLongPress();
    if (event.points.length !== 1 || draftPin) return;
    const at: LatLng = [event.lngLat.lat, event.lngLat.lng];
    longPress.current = window.setTimeout(
      () => startPlacing(at),
      LONG_PRESS_MS,
    );
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    const id = ++searchId.current;
    setSearchStatus("searching");
    setResults([]);
    try {
      const params = new URLSearchParams({
        format: "json",
        q,
        countrycodes: "ma",
        limit: "5",
        "accept-language": locale,
      });
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?${params}`,
      );
      if (!res.ok) throw new Error(`Nominatim search failed: ${res.status}`);
      const places = (await res.json()) as NominatimPlace[];
      if (id !== searchId.current) return;
      if (places.length === 0) {
        setSearchStatus("empty");
        return;
      }
      setSearchStatus("idle");
      setResults(places.length > 1 ? places : []);
      goTo(
        [parseFloat(places[0].lat), parseFloat(places[0].lon)],
        places[0].display_name,
      );
    } catch {
      if (id === searchId.current) setSearchStatus("error");
    }
  }

  function handleLocate() {
    setLocateError(null);
    if (!("geolocation" in navigator)) {
      setLocateError(t.locate.unsupported);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        goTo([coords.latitude, coords.longitude], t.locate.here);
      },
      () => {
        setLocating(false);
        setLocateError(t.locate.denied);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  const searchMessage =
    searchStatus === "searching"
      ? t.search.searching
      : searchStatus === "empty"
        ? t.search.empty
        : searchStatus === "error"
          ? t.search.error
          : null;
  const placing = draftPin !== null;

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden bg-[#e8eaed]",
        fullscreen ? "h-full" : "h-[26rem] rounded-card sm:h-[32rem]",
      )}
    >
      <MapView
        ref={mapRef}
        label={t.mapLabel}
        labels={labels}
        scrollZoom={fullscreen}
        interactiveLayerIds={placing ? [] : [CLUSTER_LAYER, CELL_LAYER]}
        cursor={placing ? "crosshair" : hovering ? "pointer" : "grab"}
        onLoad={(event) => handleView(event.target)}
        onMoveEnd={(event: ViewStateChangeEvent) => handleView(event.target)}
        onMoveStart={clearLongPress}
        onClick={handleClick}
        onContextMenu={(event) =>
          startPlacing([event.lngLat.lat, event.lngLat.lng])
        }
        onTouchStart={handleTouchStart}
        onTouchEnd={clearLongPress}
        onTouchCancel={clearLongPress}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
      >
        <MapFullscreenSync fullscreen={fullscreen} />
        {placing ? null : (
          <Source id="amane-cells" type="geojson" data={features}>
            <Layer
              id={CLUSTER_LAYER}
              type="circle"
              filter={[">", ["get", "count"], 1]}
              paint={{
                "circle-radius": 20,
                "circle-color": "#34566b",
                "circle-opacity": 0.85,
                "circle-stroke-width": 2,
                "circle-stroke-color": "#ffffff",
              }}
            />
            <Layer
              id="amane-cluster-count"
              type="symbol"
              filter={[">", ["get", "count"], 1]}
              layout={{
                "text-field": ["to-string", ["get", "count"]],
                "text-font": ["Noto Sans Bold"],
                "text-size": 14,
                "text-allow-overlap": true,
              }}
              paint={{ "text-color": "#ffffff" }}
            />
            <Layer
              id={CELL_LAYER}
              type="circle"
              filter={["==", ["get", "count"], 1]}
              paint={{
                "circle-radius": [
                  "match",
                  ["get", "band"],
                  "11+",
                  BAND_RADIUS["11+"],
                  "6-10",
                  BAND_RADIUS["6-10"],
                  "3-5",
                  BAND_RADIUS["3-5"],
                  BAND_RADIUS["1-2"],
                ],
                "circle-color": "#34566b",
                "circle-opacity": [
                  "match",
                  ["get", "band"],
                  "11+",
                  BAND_OPACITY["11+"],
                  "6-10",
                  BAND_OPACITY["6-10"],
                  "3-5",
                  BAND_OPACITY["3-5"],
                  BAND_OPACITY["1-2"],
                ],
                "circle-stroke-width": ["case", ["get", "selected"], 4, 2],
                "circle-stroke-color": [
                  "case",
                  ["get", "selected"],
                  "#ff9c45",
                  "#ffffff",
                ],
              }}
            />
            <Layer
              id="amane-cell-label"
              type="symbol"
              filter={[
                "all",
                ["get", "selected"],
                ["!=", ["get", "label"], ""],
              ]}
              layout={{
                "text-field": ["get", "label"],
                "text-font": ["Noto Sans Bold"],
                "text-size": 12,
                "text-anchor": "top",
                "text-offset": [0, 1.6],
                "text-allow-overlap": true,
              }}
              paint={{
                "text-color": "#34566b",
                "text-halo-color": "#ffffff",
                "text-halo-width": 2,
              }}
            />
          </Source>
        )}
        {placing ? (
          <ReportPin
            position={draftPin}
            onMove={movePin}
            label={t.addReport.pinLabel}
          />
        ) : null}
        {pin && !placing ? (
          <Marker
            longitude={pin.coords[1]}
            latitude={pin.coords[0]}
            color="#34566b"
            onClick={(event) => {
              event.originalEvent.stopPropagation();
              setPin({ ...pin, open: true });
            }}
          />
        ) : null}
        {pin?.open && !placing ? (
          <Popup
            longitude={pin.coords[1]}
            latitude={pin.coords[0]}
            anchor="bottom"
            offset={40}
            onClose={() =>
              setPin((current) => current && { ...current, open: false })
            }
          >
            <span dir="rtl" className="text-navy">
              {pin.label}
            </span>
          </Popup>
        ) : null}
      </MapView>

      {/* Inline-end leaves room for the zoom/compass bar and the full-screen button (top-left in RTL). */}
      <div className="absolute inset-x-3 top-3 z-10 me-16 max-w-xl space-y-2">
        <div className="flex flex-wrap gap-2">
          <form
            role="search"
            onSubmit={handleSearch}
            className="flex min-w-0 flex-1 overflow-hidden rounded-full bg-white shadow-soft"
          >
            <label htmlFor="map-place-search" className="sr-only">
              {t.search.label}
            </label>
            <input
              id="map-place-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.search.placeholder}
              autoComplete="off"
              className="min-h-11 w-full min-w-0 bg-transparent px-4 text-sm text-navy placeholder:text-navy/50 focus:outline-none"
            />
            <button
              type="submit"
              aria-label={t.search.submit}
              className="grid min-h-11 w-12 shrink-0 place-items-center bg-navy text-white hover:bg-navy-deep"
            >
              {searchStatus === "searching" ? (
                <Loader2
                  aria-hidden="true"
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <Search aria-hidden="true" size={18} />
              )}
            </button>
          </form>
          <button
            type="button"
            onClick={handleLocate}
            disabled={locating}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-navy shadow-soft hover:bg-surface disabled:opacity-60"
          >
            {locating ? (
              <Loader2 aria-hidden="true" size={16} className="animate-spin" />
            ) : (
              <LocateFixed aria-hidden="true" size={16} />
            )}
            {locating ? t.locate.locating : t.locate.label}
          </button>
        </div>

        <div aria-live="polite">
          {searchMessage || locateError ? (
            <p className="rounded-2xl bg-white px-4 py-2 text-xs text-navy shadow-soft">
              {searchMessage ?? locateError}
            </p>
          ) : null}
        </div>

        <div role="status" className="space-y-2">
          {zoom >= APPROXIMATE_NOTICE_ZOOM ? (
            <p className="rounded-2xl bg-white px-4 py-2 text-xs font-bold text-navy shadow-soft">
              {t.approximateNotice}
            </p>
          ) : null}
          {cells.length === 0 && !placing ? (
            <p className="rounded-2xl bg-white px-4 py-2 text-xs text-navy shadow-soft">
              {t.emptyView}
            </p>
          ) : null}
        </div>

        {results.length > 0 ? (
          <ul
            aria-label={t.search.results}
            className="max-h-48 divide-y divide-navy/10 overflow-y-auto rounded-2xl bg-white text-sm shadow-soft"
          >
            {results.map((place) => (
              <li key={place.place_id}>
                <button
                  type="button"
                  onClick={() => {
                    goTo(
                      [parseFloat(place.lat), parseFloat(place.lon)],
                      place.display_name,
                    );
                    setResults([]);
                  }}
                  className="block w-full truncate px-4 py-2.5 text-start text-navy hover:bg-peach"
                >
                  {place.display_name}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {/*
       * The circles are drawn in WebGL, so keyboard and screen-reader users get the visible areas
       * as buttons. The list stays visually hidden until one of its buttons is focused.
       */}
      {placing ? null : (
        <div className="absolute inset-x-3 bottom-24 z-10">
          <ul
            aria-label={t.mapLabel}
            className="sr-only max-h-40 overflow-y-auto rounded-2xl bg-white text-sm shadow-soft focus-within:not-sr-only focus-within:block"
          >
            {clusters.map((cluster) => {
              const single = cluster.cells.length === 1;
              return (
                <li key={cluster.id}>
                  <button
                    type="button"
                    aria-pressed={
                      single
                        ? cluster.cells[0].cellId === selectedId
                        : undefined
                    }
                    onClick={() => activate(cluster)}
                    className="block w-full px-4 py-2.5 text-start text-navy hover:bg-peach"
                  >
                    {clusterLabel(cluster)}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {onToggleFullscreen ? (
        // Sits directly under the zoom/compass bar.
        <MapFullscreenButton
          active={fullscreen}
          onToggle={onToggleFullscreen}
          labels={t.fullscreen}
          className="absolute end-2.5 top-[9.5rem] z-10"
        />
      ) : null}

      {onPlaceReport ? (
        placing ? (
          <div
            role="group"
            aria-label={t.addReport.button}
            className="absolute inset-x-3 bottom-10 z-10 mx-auto max-w-md rounded-card bg-white p-4 shadow-soft"
          >
            <p className="text-xs leading-6 text-navy">{t.addReport.hint}</p>
            <p role="alert" className="text-xs font-bold text-navy">
              {placeError ? t.addReport.outside : null}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={confirmPlace}
                className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-bold text-navy-deep hover:bg-primary-hover"
              >
                {t.addReport.confirm}
              </button>
              <button
                type="button"
                onClick={cancelPlacing}
                className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold text-navy underline underline-offset-4"
              >
                {t.addReport.cancel}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => startPlacing(center)}
            className="absolute end-3 bottom-10 z-10 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-navy-deep shadow-soft hover:bg-primary-hover lg:start-3 lg:end-auto"
          >
            <MapPinPlus aria-hidden="true" size={18} strokeWidth={2} />
            {t.addReport.button}
          </button>
        )
      ) : null}
    </div>
  );
}
