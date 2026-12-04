"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { RotateCw } from "lucide-react";
import {
  setWorkerUrl,
  type AllLayoutProperties,
  type Map as MapLibreMap,
} from "maplibre-gl";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import Map, {
  AttributionControl,
  Layer,
  NavigationControl,
  Source,
  type ErrorEvent,
  type MapProps,
  type MapRef,
  type ViewState,
} from "react-map-gl/maplibre";
import {
  localizeTextField,
  MAP_ATTRIBUTION,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  MAP_STYLE_URL,
  MOROCCO_VIEW,
} from "@/components/features/harassment-map/mapConfig";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getDirection, type Messages } from "@/lib/i18n";
import {
  MOROCCO_MAX_BOUNDS,
  moroccoFeature,
  moroccoMask,
} from "@/lib/geo/morocco";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types";

/*
 * MapLibre 6 looks for its worker next to its own module file, which a bundler moves. Emitting the
 * self-contained worker as a static asset and registering it keeps tiles parsing off the main thread.
 */
setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href,
);

const mask = moroccoMask();

/** Shows place names in `locale`, from each label layer's original (Arabic) `text-field`. */
function applyLabelLanguage(
  map: MapLibreMap,
  locale: Locale,
  originals: globalThis.Map<string, unknown>,
) {
  for (const layer of map.getStyle()?.layers ?? []) {
    if (layer.type !== "symbol") continue;
    if (!originals.has(layer.id)) {
      const field = map.getLayoutProperty(layer.id, "text-field");
      if (field === undefined) continue;
      originals.set(layer.id, field);
    }
    map.setLayoutProperty(
      layer.id,
      "text-field",
      localizeTextField(
        originals.get(layer.id),
        locale,
      ) as AllLayoutProperties["text-field"],
    );
  }
}

export type MapViewProps = Omit<
  MapProps,
  | "mapStyle"
  | "attributionControl"
  | "locale"
  | "maxBounds"
  | "maxZoom"
  | "style"
> & {
  /** Accessible name of the map region. */
  label: string;
  /** Zoom and compass buttons; off for static previews. */
  showNavigation?: boolean;
  labels: Messages["mapView"];
  className?: string;
  ref?: Ref<MapRef>;
  children?: ReactNode;
};

/**
 * MapLibre map over the cleaned OpenFreeMap style (see mapConfig), held to Morocco: one outline
 * including the Moroccan Sahara, a soft mask outside it, place names and control labels in the
 * active language, and a retry state when the style or tiles fail to load.
 */
export function MapView({
  label,
  labels,
  className,
  ref,
  children,
  showNavigation = true,
  minZoom = MAP_MIN_ZOOM,
  initialViewState,
  onLoad,
  onError,
  ...props
}: MapViewProps) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [retryView, setRetryView] = useState<Partial<ViewState> | null>(null);
  const mapRef = useRef<MapRef | null>(null);
  const loaded = useRef(false);
  const labelOriginals = useRef(new globalThis.Map<string, unknown>());
  const locale = useLocale();
  const rtl = getDirection(locale) === "rtl";

  // Switching language keeps the page (and map) mounted; relabel in place.
  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (map && loaded.current)
      applyLabelLanguage(map, locale, labelOriginals.current);
  }, [locale]);

  function setRef(instance: MapRef | null) {
    mapRef.current = instance;
    if (typeof ref === "function") ref(instance);
    else if (ref) ref.current = instance;
  }

  function handleError(event: ErrorEvent) {
    onError?.(event);
    // Style failures (before load) and tile failures need a retry; others degrade quietly.
    if (!loaded.current || "tile" in event) setFailed(true);
  }

  // Remounts the map (refetching style and tiles) where the camera was.
  function retry() {
    const map = mapRef.current;
    if (map) {
      const center = map.getCenter();
      setRetryView({
        longitude: center.lng,
        latitude: center.lat,
        zoom: map.getZoom(),
      });
    }
    loaded.current = false;
    setFailed(false);
    setAttempt((value) => value + 1);
  }

  return (
    <div className={cn("relative size-full", className)}>
      <Map
        key={attempt}
        ref={setRef}
        mapStyle={MAP_STYLE_URL}
        initialViewState={retryView ?? initialViewState ?? MOROCCO_VIEW}
        minZoom={minZoom}
        maxZoom={MAP_MAX_ZOOM}
        maxBounds={MOROCCO_MAX_BOUNDS}
        attributionControl={false}
        touchPitch={false}
        pitchWithRotate={false}
        locale={{
          "Map.Title": label,
          "NavigationControl.ZoomIn": labels.zoomIn,
          "NavigationControl.ZoomOut": labels.zoomOut,
          "NavigationControl.ResetBearing": labels.resetBearing,
          "AttributionControl.ToggleAttribution": labels.toggleAttribution,
          "Marker.Title": labels.marker,
          "Popup.Close": labels.closePopup,
        }}
        style={{ width: "100%", height: "100%" }}
        onLoad={(event) => {
          loaded.current = true;
          // A retry builds a new style, so its layers are read afresh.
          labelOriginals.current.clear();
          applyLabelLanguage(event.target, locale, labelOriginals.current);
          onLoad?.(event);
        }}
        onError={handleError}
        {...props}
      >
        {/* Inline-end, matching where the full-screen button sits. */}
        {showNavigation ? (
          <NavigationControl
            position={rtl ? "top-left" : "top-right"}
            visualizePitch={false}
          />
        ) : null}
        <AttributionControl
          position={rtl ? "bottom-right" : "bottom-left"}
          customAttribution={MAP_ATTRIBUTION}
        />
        <Source id="amane-morocco-mask" type="geojson" data={mask}>
          <Layer
            id="amane-morocco-mask"
            type="fill"
            paint={{ "fill-color": "#22404f", "fill-opacity": 0.14 }}
          />
        </Source>
        <Source id="amane-morocco" type="geojson" data={moroccoFeature}>
          <Layer
            id="amane-morocco-outline"
            type="line"
            paint={{ "line-color": "#2f8f8a", "line-width": 2 }}
          />
        </Source>
        {children}
      </Map>

      {failed ? (
        <div
          role="alert"
          className="absolute inset-x-3 top-1/2 z-20 mx-auto max-w-sm -translate-y-1/2 rounded-card bg-white p-4 text-center text-sm text-navy shadow-soft"
        >
          <p>{labels.tileError}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 font-bold text-navy-deep hover:bg-primary-hover"
          >
            <RotateCw aria-hidden="true" size={16} />
            {labels.retry}
          </button>
        </div>
      ) : null}
    </div>
  );
}
