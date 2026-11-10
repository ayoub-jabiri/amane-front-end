"use client";

import { motion } from "motion/react";
import type { MapCity } from "@/types";

interface ServicesMapProps {
  cities: MapCity[];
  activeCityIds: string[];
  title: string;
  note: string;
}

const MOROCCO_OUTLINE =
  "M78 6 L92 12 L96 24 L88 34 L84 46 L70 52 L58 60 L46 70 L36 80 L22 92 L8 96 L4 88 L12 76 L18 64 L24 56 L34 46 L46 36 L58 24 L68 14 Z";

/** Schematic city map. Intentionally approximate: it orients, it does not locate. */
export function ServicesMap({ cities, activeCityIds, title, note }: ServicesMapProps) {
  return (
    <figure className="rounded-card bg-surface p-5 sm:p-6">
      <figcaption className="text-sm font-bold text-navy">{title}</figcaption>
      <div dir="ltr" className="relative mx-auto mt-4 aspect-[4/3] w-full max-w-md">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full">
          <path d={MOROCCO_OUTLINE} className="fill-white stroke-border" strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
        </svg>
        <ul className="absolute inset-0">
          {cities.map((city) => {
            const active = activeCityIds.includes(city.id);
            return (
              <li
                key={city.id}
                className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1"
                style={{ left: `${city.x}%`, top: `${city.y}%` }}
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
                        ? "size-3.5 rounded-full border-2 border-white bg-primary"
                        : "size-3 rounded-full border-2 border-white bg-muted/50"
                    }
                  />
                </span>
                <span dir="rtl" className={active ? "text-xs font-bold text-navy" : "text-xs"}>
                  {city.name}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-4 text-xs leading-6">{note}</p>
    </figure>
  );
}
