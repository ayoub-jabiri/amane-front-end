"use client";

import { List, Map as MapIcon, SlidersHorizontal, X } from "lucide-react";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { AreaDetail } from "@/components/features/harassment-map/AreaDetail";
import { AreaList } from "@/components/features/harassment-map/AreaList";
import { InteractiveHarassmentMap } from "@/components/features/harassment-map/InteractiveHarassmentMap";
import { HarassmentMarkers } from "@/components/features/harassment-map/HarassmentMarkers";
import { MapLegend } from "@/components/features/harassment-map/MapLegend";
import { QuickExitButton } from "@/components/layout/QuickExitButton";
import { easeOutSoft } from "@/components/motion/variants";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { MoroccoMap } from "@/components/ui/MoroccoMap";
import { PillFilter } from "@/components/ui/PillFilter";
import { Select } from "@/components/ui/Select";
import { ViewToggle } from "@/components/ui/ViewToggle";
import { useFullscreen } from "@/hooks/useFullscreen";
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
  quickExit: { label: string; hint: string };
}

export function HarassmentMapExplorer({
  initialAreas,
  categories,
  periods,
  bands,
  t,
  quickExit,
}: HarassmentMapExplorerProps) {
  const [filters, setFilters] = useState<HarassmentFilters>(ALL_FILTERS);
  const [areas, setAreas] = useState(initialAreas);
  const [status, setStatus] = useState<Status>("ready");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<View>("map");
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Ignore responses from superseded requests when filters change quickly.
  const requestId = useRef(0);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const fsT = t.live.fullscreen;

  const {
    isFullscreen,
    toggle: toggleFullscreenMode,
    exit: exitFullscreen,
    containerRef,
    announcement,
  } = useFullscreen({
    messages: { opened: fsT.opened, closed: fsT.closed },
    // Escape closes the innermost layer first: an open map popup, then the filters panel.
    onEscape: () => {
      const popupClose = containerRef.current?.querySelector<HTMLElement>(
        ".leaflet-popup-close-button",
      );
      if (popupClose) {
        popupClose.click();
        return true;
      }
      if (filtersOpen) {
        setFiltersOpen(false);
        return true;
      }
      return false;
    },
  });

  useEffect(() => {
    const element = containerRef.current;
    if (!isFullscreen || reduceMotion || !element) return;
    const controls = animate(
      element,
      { opacity: [0, 1], scale: [0.98, 1] },
      { duration: 0.22, ease: easeOutSoft },
    );
    return () => {
      controls.stop();
      element.style.removeProperty("opacity");
      element.style.removeProperty("transform");
    };
  }, [isFullscreen, reduceMotion, containerRef]);

  function toggleFullscreen() {
    setFiltersOpen(false);
    toggleFullscreenMode();
  }

  // The list is the accessible alternative to the map, so it stays one tap away in full screen.
  function showList() {
    exitFullscreen();
    setView("list");
    requestAnimationFrame(() =>
      toolbarRef.current
        ?.querySelector<HTMLElement>('[aria-pressed="true"]')
        ?.focus(),
    );
  }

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
      <div
        className={
          isFullscreen
            ? "relative h-full"
            : "grid gap-5 lg:grid-cols-[1fr_20rem] lg:items-start"
        }
      >
        <div
          aria-busy={status === "loading"}
          className={cn(
            "transition-opacity duration-200",
            isFullscreen && "h-full",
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
              fullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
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
        {isFullscreen ? (
          // Bottom sheet on mobile (kept above Leaflet's wrapping attribution), side panel under the map controls on desktop.
          <div className="pointer-events-none absolute inset-x-3 bottom-16 z-10 flex max-h-[45dvh] flex-col gap-3 overflow-y-auto overscroll-contain *:pointer-events-auto lg:inset-x-auto lg:end-4 lg:top-44 lg:bottom-auto lg:max-h-[calc(100%-12rem)] lg:w-80">
            {selected ? (
              <AreaDetail
                area={selected}
                categories={categories}
                totalCategories={
                  filters.category === "all" ? categories.length : 1
                }
                onClose={() => setSelectedId(null)}
                t={t}
              />
            ) : null}
            <details className="self-start rounded-card bg-white shadow-soft lg:hidden">
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-5 text-sm font-bold text-navy">
                {t.legend.title}
              </summary>
              <MapLegend
                bands={bands}
                t={t.legend}
                className="border-0 pt-0 [&>p:first-child]:hidden"
              />
            </details>
            <MapLegend
              bands={bands}
              t={t.legend}
              className="hidden bg-white shadow-soft lg:block"
            />
          </div>
        ) : (
          <div className="space-y-4 lg:sticky lg:top-28">
            <AreaDetail
              area={selected}
              categories={categories}
              totalCategories={
                filters.category === "all" ? categories.length : 1
              }
              onClose={() => setSelectedId(null)}
              t={t}
            />
            <MapLegend bands={bands} t={t.legend} />
          </div>
        )}
      </div>
    );
  }

  const filterControls = (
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
  );

  const resultCount =
    status === "loading"
      ? t.states.loading
      : `${pad2(areas.length)} ${t.resultsSuffix}`;

  // The same element becomes the overlay, so the Leaflet instance is restyled, never remounted.
  return (
    <div
      ref={containerRef}
      role={isFullscreen ? "dialog" : undefined}
      aria-modal={isFullscreen || undefined}
      aria-label={isFullscreen ? fsT.dialogLabel : undefined}
      tabIndex={isFullscreen ? -1 : undefined}
      className={cn(
        isFullscreen &&
          "fixed inset-0 z-[1200] flex h-dvh flex-col overscroll-contain bg-white focus:outline-none focus-visible:outline-none",
      )}
    >
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {isFullscreen ? (
        <header className="relative z-20 border-b border-border bg-white px-[max(1rem,env(safe-area-inset-left),env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-navy max-sm:sr-only">
              {fsT.title}
            </h2>
            <p className="sr-only" aria-live="polite">
              {resultCount}
            </p>
            <div className="ms-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                aria-controls="map-fullscreen-filters"
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-surface px-3 text-sm font-bold text-navy hover:bg-peach"
              >
                <SlidersHorizontal aria-hidden="true" size={18} />
                <span className="max-sm:sr-only">{fsT.filters}</span>
              </button>
              <button
                type="button"
                onClick={showList}
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-surface px-3 text-sm font-bold text-navy hover:bg-peach"
              >
                <List aria-hidden="true" size={18} />
                <span className="max-sm:sr-only">{fsT.showList}</span>
              </button>
              <QuickExitButton
                label={quickExit.label}
                hint={quickExit.hint}
                className="px-4"
              />
              <button
                type="button"
                onClick={exitFullscreen}
                aria-label={fsT.exit}
                title={fsT.exit}
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-navy px-3 text-sm font-bold text-white hover:bg-navy-deep"
              >
                <X aria-hidden="true" size={18} strokeWidth={2.25} />
                <span aria-hidden="true" className="max-lg:hidden">
                  {fsT.exitShort}
                </span>
              </button>
            </div>
          </div>
          <p className="mt-2 text-xs leading-5">{t.live.zoomNote}</p>
          {filtersOpen ? (
            <div
              id="map-fullscreen-filters"
              className="absolute inset-x-3 top-full mt-2 max-h-[60dvh] max-w-3xl overflow-y-auto rounded-card bg-white p-5 shadow-soft"
            >
              {filterControls}
            </div>
          ) : null}
        </header>
      ) : null}

      {isFullscreen ? null : filterControls}

      {isFullscreen ? null : (
        <div
          ref={toolbarRef}
          className="mt-8 flex flex-wrap items-center justify-between gap-4"
        >
          <p className="font-bold text-navy" aria-live="polite">
            {resultCount}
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
      )}

      <div
        className={
          isFullscreen
            ? "relative min-h-0 flex-1 pb-[env(safe-area-inset-bottom)]"
            : "mt-6"
        }
      >
        {body}
      </div>
    </div>
  );
}
