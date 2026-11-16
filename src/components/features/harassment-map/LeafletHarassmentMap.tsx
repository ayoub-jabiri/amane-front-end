"use client";

import "leaflet/dist/leaflet.css";
import type { GeoJsonObject } from "geojson";
import L from "leaflet";
import { Loader2, LocateFixed, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  GeoJSON,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { bandStyles } from "@/components/features/harassment-map/bands";
import { MapFullscreenSync } from "@/components/features/harassment-map/MapFullscreenSync";
import {
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  REGION_NOTICE_ZOOM,
  TILE_ATTRIBUTION,
  TILE_URL,
} from "@/components/features/harassment-map/mapConfig";
import { MapFullscreenButton } from "@/components/ui/MapFullscreenButton";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { AggregatedHarassmentArea } from "@/types";

type LatLng = [number, number];

const MOROCCO_CENTER: LatLng = [28.5, -9.5];
const MOROCCO_BOUNDS = L.latLngBounds([19.5, -20.5], [37.5, 1.5]);
// Search and "my location" stay at a coarse zoom; users can zoom further by hand.
const FLY_ZOOM = 9;

const moroccoStyle: L.PathOptions = {
  fillColor: "#5f9ea0",
  weight: 2,
  opacity: 1,
  color: "#334155",
  fillOpacity: 0.18,
};

// Leaflet's bundled icon paths break under the Next.js bundler.
const defaultMarkerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

interface NominatimPlace {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
}

interface FlyTarget {
  coords: LatLng;
  /** Changes on every request so flying to the same place twice still moves the camera. */
  id: number;
}

function FlyToLocation({ target }: { target: FlyTarget | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo(target.coords, FLY_ZOOM, { duration: 1.5 });
  }, [target, map]);
  return null;
}

function RegionZoomWatcher({
  onChange,
}: {
  onChange: (deep: boolean) => void;
}) {
  const map = useMapEvents({
    zoomend: () => onChange(map.getZoom() > REGION_NOTICE_ZOOM),
  });
  return null;
}

// divIcon keeps circles a constant pixel size at every zoom, so deep zoom never implies a precise place.
function regionIcon(area: AggregatedHarassmentArea, selected: boolean) {
  const dot = cn(
    "block rounded-full border-2 border-white shadow-md",
    bandStyles[area.band].size,
    bandStyles[area.band].fill,
    selected && "ring-4 ring-primary",
  );
  return L.divIcon({
    className: "amane-region-marker",
    html: `<span class="${dot}"></span>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

function RegionMarker({
  area,
  selected,
  label,
  onSelect,
}: {
  area: AggregatedHarassmentArea;
  selected: boolean;
  label: string;
  onSelect: (regionId: string) => void;
}) {
  const ref = useRef<L.Marker>(null);
  const icon = useMemo(() => regionIcon(area, selected), [area, selected]);

  // Leaflet renders keyboard-focusable role="button" icons; give them a proper name and state.
  useEffect(() => {
    const element = ref.current?.getElement();
    if (!element) return;
    element.setAttribute("aria-label", label);
    element.setAttribute("aria-pressed", String(selected));
  }, [icon, label, selected]);

  return (
    <Marker
      ref={ref}
      position={[area.lat, area.lng]}
      icon={icon}
      zIndexOffset={selected ? 1000 : 0}
      eventHandlers={{ click: () => onSelect(area.regionId) }}
    >
      <Tooltip
        direction="bottom"
        offset={[0, 14]}
        permanent={selected}
        className="amane-region-tooltip"
      >
        {area.name}
      </Tooltip>
    </Marker>
  );
}

export interface LeafletHarassmentMapProps {
  areas: AggregatedHarassmentArea[];
  selectedId: string | null;
  onSelect: (regionId: string) => void;
  describe: (area: AggregatedHarassmentArea) => string;
  t: Messages["harassmentMap"]["live"];
  fullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

/**
 * Keyless Leaflet map of the aggregated regions over street tiles (see mapConfig) and the unified Morocco border.
 * Search and "my location" only move the camera locally — nothing is stored or sent to Amane.
 */
export default function LeafletHarassmentMap({
  areas,
  selectedId,
  onSelect,
  describe,
  t,
  fullscreen = false,
  onToggleFullscreen,
}: LeafletHarassmentMapProps) {
  const [border, setBorder] = useState<GeoJsonObject | null>(null);
  const [borderFailed, setBorderFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NominatimPlace[]>([]);
  const [searchStatus, setSearchStatus] = useState<
    "idle" | "searching" | "empty" | "error"
  >("idle");
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const [pin, setPin] = useState<{ coords: LatLng; label: string } | null>(
    null,
  );
  const [flyTarget, setFlyTarget] = useState<FlyTarget | null>(null);
  const [deepZoom, setDeepZoom] = useState(false);
  const searchId = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/data/morocco.geojson", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`GeoJSON request failed: ${res.status}`);
        return res.json() as Promise<GeoJsonObject>;
      })
      .then(setBorder)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error("Failed to load Morocco GeoJSON", error);
          setBorderFailed(true);
        }
      });
    return () => controller.abort();
  }, []);

  function goTo(coords: LatLng, label: string) {
    setPin({ coords, label });
    setFlyTarget({ coords, id: Date.now() });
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
        "accept-language": "ar",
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

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden bg-[#e8eaed]",
        fullscreen ? "h-full" : "h-[26rem] rounded-card sm:h-[32rem]",
      )}
    >
      {/* Inline-end leaves room for Leaflet's zoom bar and the full-screen button (top-left in RTL). */}
      <div className="absolute inset-x-3 top-3 z-[1000] me-16 max-w-xl space-y-2">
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

        <div role="status">
          {deepZoom ? (
            <p className="rounded-2xl bg-white px-4 py-2 text-xs font-bold text-navy shadow-soft">
              {t.regionZoomNotice}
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

      <MapContainer
        center={MOROCCO_CENTER}
        zoom={5}
        minZoom={MAP_MIN_ZOOM}
        maxZoom={MAP_MAX_ZOOM}
        maxBounds={MOROCCO_BOUNDS.pad(0.25)}
        maxBoundsViscosity={0.8}
        scrollWheelZoom={false}
        className="amane-leaflet-map size-full"
        aria-label={t.mapLabel}
      >
        <TileLayer
          attribution={TILE_ATTRIBUTION}
          url={TILE_URL}
          maxZoom={MAP_MAX_ZOOM}
          maxNativeZoom={MAP_MAX_ZOOM}
          keepBuffer={4}
          updateWhenIdle={L.Browser.mobile}
        />
        <RegionZoomWatcher onChange={setDeepZoom} />
        {/* Non-interactive so it never swallows clicks meant for the map or markers. */}
        {border ? (
          <GeoJSON data={border} style={moroccoStyle} interactive={false} />
        ) : null}
        <FlyToLocation target={flyTarget} />
        <MapFullscreenSync fullscreen={fullscreen} />
        {areas.map((area) => (
          <RegionMarker
            key={area.regionId}
            area={area}
            selected={area.regionId === selectedId}
            label={describe(area)}
            onSelect={onSelect}
          />
        ))}
        {pin ? (
          <Marker
            position={pin.coords}
            icon={defaultMarkerIcon}
            keyboard={false}
          >
            <Popup>
              <span dir="rtl">{pin.label}</span>
            </Popup>
          </Marker>
        ) : null}
      </MapContainer>

      {onToggleFullscreen ? (
        // Sits directly under Leaflet's zoom bar (which is enlarged to 44px in globals.css).
        <MapFullscreenButton
          active={fullscreen}
          onToggle={onToggleFullscreen}
          labels={t.fullscreen}
          className="absolute end-2.5 top-28 z-[1000]"
        />
      ) : null}
      {borderFailed ? (
        <p className="absolute inset-x-3 bottom-8 z-[1000] rounded-2xl bg-white px-4 py-2 text-xs text-navy shadow-soft">
          {t.borderError}
        </p>
      ) : null}
    </div>
  );
}
