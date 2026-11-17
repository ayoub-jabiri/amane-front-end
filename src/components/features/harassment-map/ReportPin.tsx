"use client";

import type { Feature, Polygon } from "geojson";
import type { KeyboardEvent } from "react";
import { Layer, Marker, Source } from "react-map-gl/maplibre";
import { CELL_LAT_SIZE, CELL_LNG_SIZE, snapToCell } from "@/lib/geo/snapToCell";

export type LatLng = [number, number];

const ARROW_STEPS: Record<string, LatLng> = {
  ArrowUp: [CELL_LAT_SIZE, 0],
  ArrowDown: [-CELL_LAT_SIZE, 0],
  ArrowLeft: [0, -CELL_LNG_SIZE],
  ArrowRight: [0, CELL_LNG_SIZE],
};

function cellSquare(position: LatLng): Feature<Polygon> {
  const cell = snapToCell(position[0], position[1]);
  const south = cell.lat - CELL_LAT_SIZE / 2;
  const north = cell.lat + CELL_LAT_SIZE / 2;
  const west = cell.lng - CELL_LNG_SIZE / 2;
  const east = cell.lng + CELL_LNG_SIZE / 2;
  return {
    type: "Feature",
    properties: {},
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [west, south],
          [east, south],
          [east, north],
          [west, north],
          [west, south],
        ],
      ],
    },
  };
}

/**
 * Draggable "approximate place" pin. The dashed square is the ~150 m cell the position will be
 * snapped to — only that square is ever kept. Arrow keys move the pin one cell at a time.
 * Taps on the map are handled by the parent's `onClick`.
 */
export function ReportPin({
  position,
  onMove,
  label,
}: {
  position: LatLng;
  onMove: (at: LatLng) => void;
  label: string;
}) {
  function handleKeyDown(event: KeyboardEvent) {
    const step = ARROW_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    // Otherwise MapLibre's keyboard handler pans the map too.
    event.stopPropagation();
    onMove([position[0] + step[0], position[1] + step[1]]);
  }

  return (
    <>
      <Source id="amane-report-cell" type="geojson" data={cellSquare(position)}>
        <Layer
          id="amane-report-cell-fill"
          type="fill"
          paint={{ "fill-color": "#ff9c45", "fill-opacity": 0.2 }}
        />
        <Layer
          id="amane-report-cell-line"
          type="line"
          paint={{
            "line-color": "#34566b",
            "line-width": 2,
            "line-dasharray": [3, 2],
          }}
        />
      </Source>
      <Marker
        longitude={position[1]}
        latitude={position[0]}
        anchor="center"
        draggable
        onDragEnd={(event) => onMove([event.lngLat.lat, event.lngLat.lng])}
      >
        <button
          type="button"
          aria-label={label}
          onKeyDown={handleKeyDown}
          className="grid size-11 cursor-grab place-items-center rounded-full focus-visible:outline-3 focus-visible:outline-primary active:cursor-grabbing"
        >
          <span className="block size-7 rounded-full border-4 border-white bg-primary shadow-md ring-2 ring-navy" />
        </button>
      </Marker>
    </>
  );
}
