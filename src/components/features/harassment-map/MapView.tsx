"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { RotateCw } from "lucide-react";
import { setWorkerUrl } from "maplibre-gl";
import { useRef, useState, type ReactNode, type Ref } from "react";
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
  MAP_ATTRIBUTION,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  MAP_STYLE_URL,
  MOROCCO_VIEW,
} from "@/components/features/harassment-map/mapConfig";
import type { Messages } from "@/lib/i18n";
import {
  MOROCCO_MAX_BOUNDS,
  moroccoFeature,
  moroccoMask,
} from "@/lib/geo/morocco";
import { cn } from "@/lib/utils";

/*
 * MapLibre 6 looks for its worker next to its own module file, which a bundler moves. Emitting the
 * self-contained worker as a static asset and registering it keeps tiles parsing off the main thread.
 */
setWorkerUrl(
  new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href,
);

const mask = moroccoMask();

export type MapViewProps = Omit<
  MapProps,
  | "mapStyle"
  | "attributionControl"
  | "locale"
  | "maxBounds"
  | "minZoom"
  | "maxZoom"
  | "style"
> & {
  /** Accessible name of the map region. */
  label: string;
  labels: Messages["mapView"];
  className?: string;
  ref?: Ref<MapRef>;
  children?: ReactNode;
};

/**
 * MapLibre map over the cleaned OpenFreeMap style (see mapConfig), held to Morocco: one outline
 * including the Moroccan Sahara, a soft mask outside it, Arabic control labels and a retry state
 * when the style or tiles fail to load.
 */
export function MapView({
  label,
  labels,
  className,
  ref,
  children,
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
        minZoom={MAP_MIN_ZOOM}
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
          onLoad?.(event);
        }}
        onError={handleError}
        {...props}
      >
        {/* Inline-end in RTL, matching where the full-screen button sits. */}
        <NavigationControl position="top-left" visualizePitch={false} />
        <AttributionControl
          position="bottom-right"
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
