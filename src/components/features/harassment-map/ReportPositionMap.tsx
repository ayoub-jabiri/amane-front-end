"use client";

import { useState } from "react";
import type { MapMouseEvent } from "react-map-gl/maplibre";
import { MapView } from "@/components/features/harassment-map/MapView";
import {
  ReportPin,
  type LatLng,
} from "@/components/features/harassment-map/ReportPin";
import { Button } from "@/components/ui/Button";
import { isInsideMorocco } from "@/lib/geo/morocco";
import { snapToCell } from "@/lib/geo/snapToCell";
import type { Messages } from "@/lib/i18n";
import type { SnappedPosition } from "@/types";

export interface ReportPositionMapProps {
  /** Where the pin starts; without one the map opens on Morocco and waits for a tap. */
  initial: LatLng | null;
  onUse: (position: SnappedPosition) => void;
  t: Messages["mapReport"]["position"];
  labels: Messages["mapView"];
}

/** Optional map picker for the report wizard. Only the snapped ~150 m cell ever leaves it. */
export default function ReportPositionMap({
  initial,
  onUse,
  t,
  labels,
}: ReportPositionMapProps) {
  const [pin, setPin] = useState<LatLng | null>(initial);
  const [outside, setOutside] = useState(false);

  function move(at: LatLng) {
    setOutside(false);
    setPin(at);
  }

  function use() {
    if (!pin) return;
    // Validate the raw point first; only an accepted point is snapped.
    if (!isInsideMorocco(pin[0], pin[1])) {
      setOutside(true);
      return;
    }
    onUse(snapToCell(pin[0], pin[1]));
  }

  return (
    <div className="space-y-3">
      <div className="h-80 overflow-hidden rounded-2xl sm:h-96">
        <MapView
          label={t.mapLabel}
          labels={labels}
          initialViewState={
            initial
              ? { latitude: initial[0], longitude: initial[1], zoom: 16 }
              : undefined
          }
          scrollZoom={false}
          onClick={(event: MapMouseEvent) =>
            move([event.lngLat.lat, event.lngLat.lng])
          }
        >
          {pin ? (
            <ReportPin position={pin} onMove={move} label={t.approximate} />
          ) : null}
        </MapView>
      </div>
      {outside ? (
        <p role="alert" className="text-sm font-bold text-navy">
          {t.outside}
        </p>
      ) : null}
      <Button variant="secondary" onClick={use} disabled={!pin}>
        {t.useMapPosition}
      </Button>
    </div>
  );
}
