"use client";

import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import type { HarassmentLiveMapProps } from "@/components/features/harassment-map/HarassmentLiveMap";
import { Button } from "@/components/ui/Button";
import type { Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// MapLibre needs WebGL and `window`, so the chunk is loaded lazily on the client.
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
  t: Messages["harassmentMap"];
};

/** The MapLibre map, loaded as soon as the page opens; a crash shows an error with a retry. */
export function InteractiveHarassmentMap({
  t,
  fullscreen = false,
  ...mapProps
}: InteractiveHarassmentMapProps) {
  const [failed, setFailed] = useState(false);
  // A new key remounts the boundary so a retry starts from a clean state.
  const [attempt, setAttempt] = useState(0);

  if (failed) {
    return (
      <div
        role="alert"
        className={cn(
          "grid min-h-[26rem] place-items-center rounded-card bg-[#e8eaed] p-5 sm:min-h-[32rem]",
          fullscreen && "h-full",
        )}
      >
        <div className="max-w-md rounded-card bg-white p-6 text-center shadow-soft sm:p-8">
          <p className="text-sm leading-7 text-navy">{t.live.error}</p>
          <Button
            className="mt-4"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            {t.states.retry}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <figure className={fullscreen ? "h-full" : undefined}>
      <MapBoundary key={attempt} onError={() => setFailed(true)}>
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
