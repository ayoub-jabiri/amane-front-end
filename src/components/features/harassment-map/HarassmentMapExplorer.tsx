"use client";

import { List, Map as MapIcon } from "lucide-react";
import { useRef, useState } from "react";
import { AreaDetail } from "@/components/features/harassment-map/AreaDetail";
import { AreaList } from "@/components/features/harassment-map/AreaList";
import { InteractiveHarassmentMap } from "@/components/features/harassment-map/InteractiveHarassmentMap";
import { HarassmentMarkers } from "@/components/features/harassment-map/HarassmentMarkers";
import { MapLegend } from "@/components/features/harassment-map/MapLegend";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MoroccoMap } from "@/components/ui/MoroccoMap";
import { PillFilter } from "@/components/ui/PillFilter";
import { Select } from "@/components/ui/Select";
import { ViewToggle } from "@/components/ui/ViewToggle";
import {
  ALL_FILTERS,
  getAggregatedHarassmentAreas,
} from "@/lib/api/harassment";
import type { Messages } from "@/lib/i18n";
import { cn, pad2 } from "@/lib/utils";
import type {
  AggregatedHarassmentArea,
  HarassmentCategory,
  HarassmentFilters,
  HarassmentPeriod,
  ReportBand,
} from "@/types";

type View = "map" | "list";
type Status = "ready" | "loading" | "error";

interface HarassmentMapExplorerProps {
  initialAreas: AggregatedHarassmentArea[];
  categories: HarassmentCategory[];
  periods: HarassmentPeriod[];
  bands: ReportBand[];
  t: Messages["harassmentMap"];
}

export function HarassmentMapExplorer({
  initialAreas,
  categories,
  periods,
  bands,
  t,
}: HarassmentMapExplorerProps) {
  const [filters, setFilters] = useState<HarassmentFilters>(ALL_FILTERS);
  const [areas, setAreas] = useState(initialAreas);
  const [status, setStatus] = useState<Status>("ready");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<View>("map");
  // Ignore responses from superseded requests when filters change quickly.
  const requestId = useRef(0);

  async function load(next: HarassmentFilters) {
    const id = ++requestId.current;
    setStatus("loading");
    try {
      const result = await getAggregatedHarassmentAreas(next, {
        simulateLatency: true,
      });
      if (id !== requestId.current) return;
      setAreas(result);
      setSelectedId((current) =>
        result.some((area) => area.regionId === current) ? current : null,
      );
      setStatus("ready");
    } catch {
      if (id === requestId.current) setStatus("error");
    }
  }

  function applyFilters(next: HarassmentFilters) {
    setFilters(next);
    void load(next);
  }

  const describe = (area: AggregatedHarassmentArea) =>
    `${area.name}: ${t.legend.bands[area.band]}`;
  const selected = areas.find((area) => area.regionId === selectedId) ?? null;
  const toggleSelect = (regionId: string) =>
    setSelectedId((current) => (current === regionId ? null : regionId));

  let body;
  if (status === "error") {
    body = (
      <Card
        className="flex flex-col items-center gap-3 py-12 text-center"
        aria-labelledby="map-error-title"
      >
        <p
          id="map-error-title"
          role="alert"
          className="text-lg font-bold text-navy"
        >
          {t.states.errorTitle}
        </p>
        <p className="text-sm">{t.states.errorBody}</p>
        <button
          type="button"
          onClick={() => void load(filters)}
          className="min-h-11 text-sm font-bold text-navy underline underline-offset-4"
        >
          {t.states.retry}
        </button>
      </Card>
    );
  } else if (areas.length === 0 && status === "ready") {
    body = (
      <EmptyState
        title={t.states.emptyTitle}
        description={t.states.emptyBody}
        action={
          <button
            type="button"
            onClick={() => applyFilters(ALL_FILTERS)}
            className="min-h-11 text-sm font-bold text-navy underline underline-offset-4"
          >
            {t.states.reset}
          </button>
        }
      />
    );
  } else {
    body = (
      <div className="grid gap-5 lg:grid-cols-[1fr_20rem] lg:items-start">
        <div
          aria-busy={status === "loading"}
          className={cn(
            "transition-opacity duration-200",
            status === "loading" && "pointer-events-none opacity-50",
          )}
        >
          {view === "map" ? (
            <InteractiveHarassmentMap
              areas={areas}
              selectedId={selectedId}
              onSelect={toggleSelect}
              describe={describe}
              t={t}
              fallback={
                <MoroccoMap title={t.mapTitle} note={t.mapNote}>
                  <HarassmentMarkers
                    areas={areas}
                    describe={describe}
                    selectedId={selectedId}
                    onSelect={toggleSelect}
                    label={t.mapLabel}
                  />
                </MoroccoMap>
              }
            />
          ) : (
            <AreaList
              areas={areas}
              selectedId={selectedId}
              onSelect={toggleSelect}
              title={t.listTitle}
              bandSuffix={t.sharedReports}
            />
          )}
        </div>
        <div className="space-y-4 lg:sticky lg:top-28">
          <AreaDetail
            area={selected}
            categories={categories}
            totalCategories={filters.category === "all" ? categories.length : 1}
            onClose={() => setSelectedId(null)}
            t={t}
          />
          <MapLegend bands={bands} t={t.legend} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        role="group"
        aria-label={t.filters.label}
        className="grid gap-4 lg:grid-cols-[1fr_18rem] lg:items-center"
      >
        <PillFilter
          label={t.filters.category}
          value={filters.category}
          onChange={(category) =>
            applyFilters({
              ...filters,
              category: category as HarassmentFilters["category"],
            })
          }
          options={[
            { value: "all", label: t.filters.allCategories },
            ...categories.map((category) => ({
              value: category.id,
              label: category.label,
            })),
          ]}
        />
        <Select
          id="harassment-period"
          label={t.filters.period}
          value={filters.period}
          onChange={(event) =>
            applyFilters({
              ...filters,
              period: event.target.value as HarassmentFilters["period"],
            })
          }
          options={[
            { value: "all", label: t.filters.allPeriods },
            ...periods.map((period) => ({
              value: period.id,
              label: period.label,
            })),
          ]}
        />
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <p className="font-bold text-navy" aria-live="polite">
          {status === "loading"
            ? t.states.loading
            : `${pad2(areas.length)} ${t.resultsSuffix}`}
        </p>
        <ViewToggle
          label={t.view.label}
          value={view}
          onChange={setView}
          options={[
            { value: "map", label: t.view.map, icon: MapIcon },
            { value: "list", label: t.view.list, icon: List },
          ]}
        />
      </div>

      <div className="mt-6">{body}</div>
    </div>
  );
}
