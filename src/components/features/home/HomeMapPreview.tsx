"use client";

import dynamic from "next/dynamic";
import type { HomeLiveMapProps } from "@/components/features/home/HomeLiveMap";

// MapLibre needs WebGL and `window`, so the map is rendered in the browser only.
const HomeLiveMap = dynamic(() => import("@/components/features/home/HomeLiveMap"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-white" />,
});

interface HomeMapPreviewProps extends HomeLiveMapProps {
  note: string;
}

/** Home page map card: the real map of Morocco with city markers, read-only (the full map is on /map). */
export function HomeMapPreview({ areas, label, labels, note }: HomeMapPreviewProps) {
  return (
    <figure className="rounded-card bg-surface p-5 sm:p-6">
      <figcaption className="text-sm font-bold text-navy">{label}</figcaption>
      <div className="relative mx-auto mt-4 aspect-square w-full max-w-md overflow-hidden rounded-2xl bg-white">
        <HomeLiveMap areas={areas} label={label} labels={labels} />
      </div>
      <p className="mt-4 text-xs leading-6">{note}</p>
    </figure>
  );
}
