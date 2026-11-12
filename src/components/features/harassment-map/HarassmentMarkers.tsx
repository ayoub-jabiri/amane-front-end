"use client";

import { motion } from "motion/react";
import { bandStyles } from "@/components/features/harassment-map/bands";
import { cn } from "@/lib/utils";
import type { AggregatedHarassmentArea } from "@/types";

interface HarassmentMarkersProps {
  areas: AggregatedHarassmentArea[];
  /** Accessible name for each interactive marker, e.g. "الدار البيضاء - سطات: 20 تقريراً أو أكثر". */
  describe?: (area: AggregatedHarassmentArea) => string;
  selectedId?: string | null;
  /** When omitted, markers are decorative and hidden from assistive tech (previews). */
  onSelect?: (regionId: string) => void;
  label?: string;
}

/** Aggregated region markers drawn over `MoroccoMap`. Size/opacity encode the report band. */
export function HarassmentMarkers({
  areas,
  describe,
  selectedId,
  onSelect,
  label,
}: HarassmentMarkersProps) {
  return (
    <ul
      className="absolute inset-0"
      aria-label={onSelect ? label : undefined}
      aria-hidden={onSelect ? undefined : true}
    >
      {areas.map((area, index) => {
        const selected = area.regionId === selectedId;
        const dot = cn(
          "block rounded-full border-2 border-white shadow-sm transition-[box-shadow] duration-200",
          bandStyles[area.band].size,
          bandStyles[area.band].fill,
          selected && "ring-4 ring-primary",
        );
        return (
          <motion.li
            key={area.regionId}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${area.x}%`, top: `${area.y}%` }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: 0.35,
              delay: index * 0.04,
              ease: "easeOut",
            }}
          >
            {onSelect ? (
              <button
                type="button"
                aria-pressed={selected}
                aria-label={describe ? describe(area) : area.name}
                onClick={() => onSelect(area.regionId)}
                className="group relative grid size-11 place-items-center rounded-full"
              >
                <span
                  className={cn(
                    dot,
                    "group-hover:ring-4 group-hover:ring-primary/50",
                  )}
                />
                <span
                  dir="rtl"
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute top-full z-10 mt-0.5 rounded-full bg-white px-2 py-0.5 text-[0.6875rem] font-bold whitespace-nowrap text-navy shadow-soft",
                    selected
                      ? "block"
                      : "hidden group-hover:block group-focus-visible:block",
                  )}
                >
                  {area.name}
                </span>
              </button>
            ) : (
              <span className={dot} />
            )}
          </motion.li>
        );
      })}
    </ul>
  );
}
