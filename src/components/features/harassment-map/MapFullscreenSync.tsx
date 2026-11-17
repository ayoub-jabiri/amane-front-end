"use client";

import { useEffect } from "react";
import { useMap } from "react-map-gl/maplibre";

/** Must outlast the overlay's enter animation so MapLibre measures the final size. */
export const FULLSCREEN_SETTLE_MS = 260;

/**
 * Keeps the single MapLibre instance in step with the full-screen layout: re-measures right
 * after the toggle and again once the overlay animation has settled.
 */
export function MapFullscreenSync({ fullscreen }: { fullscreen: boolean }) {
  const { current: map } = useMap();

  useEffect(() => {
    if (!map) return;
    const frame = requestAnimationFrame(() => map.resize());
    const timer = window.setTimeout(() => map.resize(), FULLSCREEN_SETTLE_MS);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [fullscreen, map]);

  return null;
}
