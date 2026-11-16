"use client";

import { useEffect } from "react";
import { useMap } from "react-leaflet";

/** Must outlast the overlay's enter animation so Leaflet measures the final size. */
export const FULLSCREEN_SETTLE_MS = 260;

/**
 * Keeps the single Leaflet instance in step with the full-screen layout: re-measures after the
 * container resizes and only enables wheel zoom when the map owns the whole viewport.
 */
export function MapFullscreenSync({ fullscreen }: { fullscreen: boolean }) {
  const map = useMap();

  useEffect(() => {
    if (fullscreen) map.scrollWheelZoom.enable();
    else map.scrollWheelZoom.disable();

    const frame = requestAnimationFrame(() => map.invalidateSize());
    const timer = window.setTimeout(
      () => map.invalidateSize({ pan: false }),
      FULLSCREEN_SETTLE_MS,
    );
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [fullscreen, map]);

  return null;
}
