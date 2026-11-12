"use client";

import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
} from "@vis.gl/react-google-maps";
import { Lock } from "lucide-react";
import { Component, useEffect, useState, type ReactNode } from "react";
import { bandStyles } from "@/components/features/harassment-map/bands";
import { Button } from "@/components/ui/Button";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { AggregatedHarassmentArea } from "@/types";

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
// Advanced markers need a Map ID; Google's DEMO_MAP_ID works for development.
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";

const MOROCCO_CENTER = { lat: 29.2, lng: -9.2 };
const MOROCCO_BOUNDS = { north: 37.5, south: 19.5, west: -20.5, east: 1.5 };

type Mode = "consent" | "google" | "simple";

// In-memory only (no cookies/storage): remembers the choice while the page stays open,
// so switching to list view or changing filters doesn't ask again.
let rememberedMode: Mode = "consent";

/** Keeps a Google failure (e.g. rejected key tearing down the map) from crashing the page. */
class GoogleMapBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { crashed: boolean }
> {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.crashed ? null : this.props.children;
  }
}

interface GoogleHarassmentMapProps {
  areas: AggregatedHarassmentArea[];
  selectedId: string | null;
  onSelect: (regionId: string) => void;
  describe: (area: AggregatedHarassmentArea) => string;
  /** Schematic map shown without a key, on refusal, or when Google fails to load. */
  fallback: ReactNode;
  t: Messages["harassmentMap"];
}

/**
 * Real Google Maps view of the aggregated regions. Nothing is requested from Google
 * until the visitor explicitly agrees; zoom is capped so circles stay region-level.
 */
export function GoogleHarassmentMap({
  areas,
  selectedId,
  onSelect,
  describe,
  fallback,
  t,
}: GoogleHarassmentMapProps) {
  const [mode, setModeState] = useState<Mode>(rememberedMode);
  const [failed, setFailed] = useState(false);
  const setMode = (next: Mode) => {
    rememberedMode = next;
    setModeState(next);
  };

  useEffect(() => {
    if (mode !== "google") return;
    // Google calls this global when the key is invalid or not authorised for this domain.
    const w = window as Window & { gm_authFailure?: () => void };
    w.gm_authFailure = () => setFailed(true);
    return () => {
      delete w.gm_authFailure;
    };
  }, [mode]);

  if (!API_KEY || mode === "simple") return <>{fallback}</>;

  if (failed) {
    return (
      <div className="space-y-3">
        <p
          role="alert"
          className="rounded-2xl bg-peach px-4 py-3 text-sm text-navy"
        >
          {t.google.error}
        </p>
        {fallback}
      </div>
    );
  }

  if (mode === "consent") {
    return (
      <div className="grid min-h-[26rem] place-items-center rounded-card bg-[#e8eaed] p-5 sm:min-h-[32rem]">
        <div className="max-w-md rounded-card bg-white p-6 text-center shadow-soft sm:p-8">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-peach text-navy">
            <Lock aria-hidden="true" size={20} strokeWidth={2} />
          </span>
          <h3 className="mt-4 text-lg font-bold text-navy">
            {t.google.consentTitle}
          </h3>
          <p className="mt-2 text-sm leading-7">{t.google.consentBody}</p>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Button onClick={() => setMode("google")}>{t.google.load}</Button>
            <button
              type="button"
              onClick={() => setMode("simple")}
              className="min-h-11 text-sm font-bold text-navy underline underline-offset-4"
            >
              {t.google.useSimple}
            </button>
          </div>
          <p className="mt-2 text-xs leading-6">{t.google.simpleNote}</p>
        </div>
      </div>
    );
  }

  return (
    <figure>
      <GoogleMapBoundary onError={() => setFailed(true)}>
        <APIProvider
          apiKey={API_KEY}
          language="ar"
          region="MA"
          onError={() => setFailed(true)}
        >
          <div
            role="region"
            aria-label={t.google.mapLabel}
            className="h-[26rem] overflow-hidden rounded-card bg-[#e8eaed] sm:h-[32rem]"
          >
            <GoogleMap
              mapId={MAP_ID}
              defaultCenter={MOROCCO_CENTER}
              defaultZoom={5}
              minZoom={4}
              maxZoom={8}
              restriction={{
                latLngBounds: MOROCCO_BOUNDS,
                strictBounds: false,
              }}
              gestureHandling="cooperative"
              streetViewControl={false}
              clickableIcons={false}
              reuseMaps
            >
              {areas.map((area) => {
                const selected = area.regionId === selectedId;
                return (
                  <AdvancedMarker
                    key={area.regionId}
                    position={{ lat: area.lat, lng: area.lng }}
                    zIndex={selected ? 10 : 1}
                  >
                    <button
                      type="button"
                      aria-pressed={selected}
                      aria-label={describe(area)}
                      onClick={() => onSelect(area.regionId)}
                      className="group relative grid size-11 place-items-center rounded-full"
                    >
                      <span
                        className={cn(
                          "block rounded-full border-2 border-white shadow-md transition-[box-shadow] duration-200 group-hover:ring-4 group-hover:ring-primary/50",
                          bandStyles[area.band].size,
                          bandStyles[area.band].fill,
                          selected && "ring-4 ring-primary",
                        )}
                      />
                      <span
                        dir="rtl"
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute top-full mt-0.5 rounded-full bg-white px-2 py-0.5 text-[0.6875rem] font-bold whitespace-nowrap text-navy shadow-soft",
                          selected
                            ? "block"
                            : "hidden group-hover:block group-focus-visible:block",
                        )}
                      >
                        {area.name}
                      </span>
                    </button>
                  </AdvancedMarker>
                );
              })}
            </GoogleMap>
          </div>
        </APIProvider>
      </GoogleMapBoundary>
      <figcaption className="mt-2 text-xs leading-6">
        {t.google.zoomNote}
      </figcaption>
    </figure>
  );
}
