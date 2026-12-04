"use client";

import { motion } from "motion/react";
import provinceMap from "@/data/province-map.json";
import type { MapCity } from "@/types";

interface ServicesMapProps {
  cities: MapCity[];
  activeCityIds: string[];
  title: string;
  note: string;
}

/** Province fills, lightest to darkest, in the brand's orange (active provinces only). */
const SHADES: Record<string, string> = {
  khouribga: "#ffe3c8",
  "fkih-ben-salah": "#ffd2a6",
  khenifra: "#ffc58f",
  "beni-mellal": "#ffb675",
  azilal: "#ffa65a",
};
const INACTIVE = "#ffffff";
/** Stacked copies under the map give it a raised, 3D edge. */
const DEPTH = 8;
const { width, height, provinces } = provinceMap;
const viewHeight = height + DEPTH + 2;
const label = new Map(provinces.map((p) => [p.id, p.label]));

/** Province map of the Béni Mellal-Khénifra region. It orients and never locates. */
export function ServicesMap({ cities, activeCityIds, title, note }: ServicesMapProps) {
  return (
    <figure className="rounded-card bg-surface p-5 sm:p-6">
      <figcaption className="text-sm font-bold text-navy">{title}</figcaption>
      <div
        dir="ltr"
        className="relative mx-auto mt-4 w-full max-w-sm"
        style={{ aspectRatio: `${width + 2} / ${viewHeight}` }}
      >
        <svg
          viewBox={`-1 -1 ${width + 2} ${viewHeight}`}
          aria-hidden="true"
          className="absolute inset-0 size-full overflow-visible drop-shadow-[0_10px_14px_rgba(34,64,79,0.18)]"
        >
          {Array.from({ length: DEPTH }, (_, i) => (
            <g key={i} transform={`translate(0 ${DEPTH - i})`} className={i === 0 ? "fill-[#d9c2ad]" : "fill-[#ead8c7]"}>
              {provinces.map((p) => (
                <path key={p.id} d={p.d} />
              ))}
            </g>
          ))}
          {provinces.map((p) => (
            <path
              key={p.id}
              d={p.d}
              fill={activeCityIds.includes(p.id) ? SHADES[p.id] : INACTIVE}
              className="stroke-white transition-[fill] duration-300"
              strokeWidth={1.5}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        <ul className="absolute inset-0">
          {cities.map((city) => {
            const point = label.get(city.id);
            if (!point) return null;
            const active = activeCityIds.includes(city.id);
            return (
              <li
                key={city.id}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
                style={{ left: `${(point.x * width) / (width + 2)}%`, top: `${(point.y * height) / viewHeight}%` }}
              >
                <span className="relative grid size-4 place-items-center">
                  {active ? (
                    <motion.span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-primary/40"
                      animate={{ scale: [1, 2.2], opacity: [0.7, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                    />
                  ) : null}
                  <span
                    className={
                      active
                        ? "size-3.5 rounded-full border-2 border-white bg-navy"
                        : "size-3 rounded-full border-2 border-white bg-muted/50"
                    }
                  />
                </span>
                <span
                  dir="auto"
                  className={
                    active
                      ? "max-w-24 text-center text-xs font-bold leading-4 text-navy"
                      : "max-w-24 text-center text-xs leading-4"
                  }
                >
                  {city.name}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-4 text-xs leading-6">{note}</p>
      <p className="mt-1 text-[0.6875rem] leading-5 text-muted">
        <bdi>© OpenStreetMap contributors (geoBoundaries)</bdi>
      </p>
    </figure>
  );
}
