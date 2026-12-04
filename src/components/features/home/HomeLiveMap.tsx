"use client";

import { Marker } from "react-map-gl/maplibre";
import { BandDot } from "@/components/features/harassment-map/bands";
import { MapView } from "@/components/features/harassment-map/MapView";
import type { Messages } from "@/lib/i18n";
import { MOROCCO_BBOX } from "@/lib/geo/morocco";
import type { HarassmentCityArea } from "@/types";

export interface HomeLiveMapProps {
  areas: HarassmentCityArea[];
  label: string;
  labels: Messages["mapView"];
}

/** The harassment map's tiles and outline, framed on the whole country, with one dot per city. */
export default function HomeLiveMap({ areas, label, labels }: HomeLiveMapProps) {
  return (
    <MapView
      label={label}
      labels={labels}
      interactive={false}
      showNavigation={false}
      // Narrow screens need to zoom out further than the full map allows to show the whole country.
      minZoom={2}
      initialViewState={{ bounds: MOROCCO_BBOX, fitBoundsOptions: { padding: 16 } }}
    >
      {areas.map((area) => (
        <Marker key={area.cityId} longitude={area.lng} latitude={area.lat}>
          <BandDot band={area.band} className="shadow-sm" />
        </Marker>
      ))}
    </MapView>
  );
}
