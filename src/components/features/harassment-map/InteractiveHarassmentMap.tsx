"use client";

import { Lock } from "lucide-react";
import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import type { HarassmentLiveMapProps } from "@/components/features/harassment-map/HarassmentLiveMap";
import { Button } from "@/components/ui/Button";
import type { Messages } from "@/lib/i18n";

// MapLibre needs WebGL and `window`; the chunk is only requested after consent, on the client
// (the server always renders the consent card).
const HarassmentLiveMap = lazy(
  () => import("@/components/features/harassment-map/HarassmentLiveMap"),
);

function MapLoading({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="grid h-[26rem] place-items-center rounded-card bg-[#e8eaed] text-sm text-navy sm:h-[32rem]"
    >
      {label}
    </div>
  );
}

type Mode = "consent" | "live" | "simple";

// In-memory only (no cookies/storage): remembers the choice while the page stays open,
// so switching to list view or changing filters doesn't ask again.
let rememberedMode: Mode = "consent";

/** Keeps a map failure (e.g. a chunk or tile-layer crash) from taking down the page. */
class MapBoundary extends Component<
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

type InteractiveHarassmentMapProps = Omit<HarassmentLiveMapProps, "t"> & {
  /** Schematic map shown on refusal or when the interactive map fails. */
  fallback: ReactNode;
  t: Messages["harassmentMap"];
};

/**
 * Consent-gated MapLibre map. Nothing is requested from OpenFreeMap or OpenStreetMap until the visitor agrees.
 */
export function InteractiveHarassmentMap({
  fallback,
  t,
  fullscreen = false,
  ...mapProps
}: InteractiveHarassmentMapProps) {
  const [mode, setModeState] = useState<Mode>(rememberedMode);
  const [failed, setFailed] = useState(false);
  const setMode = (next: Mode) => {
    rememberedMode = next;
    setModeState(next);
  };

  if (mode === "simple") return <>{fallback}</>;

  if (failed) {
    return (
      <div className="space-y-3">
        <p
          role="alert"
          className="rounded-2xl bg-peach px-4 py-3 text-sm text-navy"
        >
          {t.live.error}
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
            {t.live.consentTitle}
          </h3>
          <p className="mt-2 text-sm leading-7">{t.live.consentBody}</p>
          <div className="mt-5 flex flex-col items-center gap-2">
            <Button onClick={() => setMode("live")}>{t.live.load}</Button>
            <button
              type="button"
              onClick={() => setMode("simple")}
              className="min-h-11 text-sm font-bold text-navy underline underline-offset-4"
            >
              {t.live.useSimple}
            </button>
          </div>
          <p className="mt-2 text-xs leading-6">{t.live.simpleNote}</p>
        </div>
      </div>
    );
  }

  return (
    <figure className={fullscreen ? "h-full" : undefined}>
      <MapBoundary onError={() => setFailed(true)}>
        <Suspense fallback={<MapLoading label={t.live.loading} />}>
          <HarassmentLiveMap
            {...mapProps}
            t={t.live}
            fullscreen={fullscreen}
          />
        </Suspense>
      </MapBoundary>
      {/* In full screen the same note is shown in the overlay header. */}
      <figcaption className={fullscreen ? "sr-only" : "mt-2 text-xs leading-6"}>
        {t.live.zoomNote}
      </figcaption>
    </figure>
  );
}
