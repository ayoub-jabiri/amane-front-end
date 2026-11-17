"use client";

import {
  BandDot,
  formatBand,
} from "@/components/features/harassment-map/bands";
import { cn } from "@/lib/utils";
import type { HarassmentCell } from "@/types";

interface AreaListProps {
  cells: HarassmentCell[];
  cityNames: Record<string, string>;
  selectedId: string | null;
  onSelect: (cellId: string) => void;
  title: string;
  bandSuffix: string;
  unnamed: string;
}

/** Accessible, non-visual alternative to the map: the same cells, grouped by city. */
export function AreaList({
  cells,
  cityNames,
  selectedId,
  onSelect,
  title,
  bandSuffix,
  unnamed,
}: AreaListProps) {
  const byCity = new Map<string, HarassmentCell[]>();
  for (const cell of cells)
    byCity.set(cell.cityId, [...(byCity.get(cell.cityId) ?? []), cell]);

  return (
    <div className="rounded-card bg-surface p-5 sm:p-6">
      <h2 className="text-sm font-bold text-navy">{title}</h2>
      <div className="mt-4 space-y-6">
        {[...byCity.entries()].map(([cityId, cityCells]) => (
          <section key={cityId} aria-labelledby={`area-list-${cityId}`}>
            <h3
              id={`area-list-${cityId}`}
              className="text-xs font-bold text-navy"
            >
              {cityNames[cityId] ?? cityId}
            </h3>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {cityCells.map((cell) => {
                const selected = cell.cellId === selectedId;
                return (
                  <li key={cell.cellId}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onSelect(cell.cellId)}
                      className={cn(
                        "flex min-h-13 w-full items-center gap-3 rounded-2xl px-4 py-2 text-start transition-colors",
                        selected
                          ? "bg-navy text-white"
                          : "bg-white text-navy hover:bg-peach",
                      )}
                    >
                      <span className="grid size-9 shrink-0 place-items-center">
                        <BandDot band={cell.band} />
                      </span>
                      <span className="flex-1 text-sm font-bold">
                        {cell.label ?? unnamed}
                      </span>
                      <span className="text-xs whitespace-nowrap">
                        <span dir="ltr">{formatBand(cell.band)}</span>{" "}
                        {bandSuffix}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
