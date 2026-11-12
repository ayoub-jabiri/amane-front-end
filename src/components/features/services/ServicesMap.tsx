"use client";

import { motion } from "motion/react";
import { MoroccoMap } from "@/components/ui/MoroccoMap";
import type { MapCity } from "@/types";

interface ServicesMapProps {
  cities: MapCity[];
  activeCityIds: string[];
  title: string;
  note: string;
}

/** Schematic city map. Intentionally approximate: it orients, it does not locate. */
export function ServicesMap({ cities, activeCityIds, title, note }: ServicesMapProps) {
  return (
    <MoroccoMap title={title} note={note}>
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
    </MoroccoMap>
  );
}
