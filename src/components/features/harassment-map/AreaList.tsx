"use client";

import {
  BandDot,
  formatBand,
} from "@/components/features/harassment-map/bands";
import { cn } from "@/lib/utils";
import type { AggregatedHarassmentArea } from "@/types";

interface AreaListProps {
  areas: AggregatedHarassmentArea[];
  selectedId: string | null;
  onSelect: (regionId: string) => void;
  title: string;
  bandSuffix: string;
}

/** Accessible, non-visual alternative to the map: same aggregates as a list. */
export function AreaList({
  areas,
  selectedId,
  onSelect,
  title,
  bandSuffix,
}: AreaListProps) {
  return (
    <div className="rounded-card bg-surface p-5 sm:p-6">
      <h2 className="text-sm font-bold text-navy">{title}</h2>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {areas.map((area) => {
          const selected = area.regionId === selectedId;
          return (
            <li key={area.regionId}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(area.regionId)}
                className={cn(
                  "flex min-h-13 w-full items-center gap-3 rounded-2xl px-4 py-2 text-start transition-colors",
                  selected
                    ? "bg-navy text-white"
                    : "bg-white text-navy hover:bg-peach",
                )}
              >
                <span className="grid size-9 shrink-0 place-items-center">
                  <BandDot band={area.band} />
                </span>
                <span className="flex-1 text-sm font-bold">{area.name}</span>
                <span className="text-xs whitespace-nowrap">
                  <span dir="ltr">{formatBand(area.band)}</span> {bandSuffix}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
