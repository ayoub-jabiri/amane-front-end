"use client";

import { List, Map as MapIcon, SlidersHorizontal, X } from "lucide-react";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { useRouter } from "@/components/i18n/navigation";
import { AreaDetail } from "@/components/features/harassment-map/AreaDetail";
import { AreaList } from "@/components/features/harassment-map/AreaList";
import { InteractiveHarassmentMap } from "@/components/features/harassment-map/InteractiveHarassmentMap";
import { MapLegend } from "@/components/features/harassment-map/MapLegend";
import { setReportDraft } from "@/components/features/harassment-map/reportDraft";
import { QuickExitButton } from "@/components/layout/QuickExitButton";
import { easeOutSoft } from "@/components/motion/variants";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PillFilter } from "@/components/ui/PillFilter";
import { Select } from "@/components/ui/Select";
import { ViewToggle } from "@/components/ui/ViewToggle";
import { useFullscreen } from "@/hooks/useFullscreen";
import { toApiError } from "@/lib/api/errors";
import {
  ALL_FILTERS,
  cellsInBounds,
  cellsPath,
  getCells,
  needsViewRequest,
  snapBounds,
} from "@/lib/api/harassment";
import type { Messages } from "@/lib/i18n";
import { cn, pad2 } from "@/lib/utils";
import type {
  HarassmentCategory,
  HarassmentCell,
  HarassmentFilters,
  HarassmentPeriod,
  MapBounds,
  ReportBand,
  SnappedPosition,
} from "@/types";

type View = "map" | "list";
type Status = "ready" | "loading" | "error";
type LoadError = { kind: "rateLimited" | "connection" | "generic"; retryAfter?: number };

/** Waits for the map to settle before asking for a zoomed-in view. */
const VIEW_DEBOUNCE_MS = 300;
const MAX_RETRY_WAIT_S = 60;

function describeLoadError(error: unknown): LoadError {
  const { kind, retryAfter } = toApiError(error);
  if (kind === "rateLimited") {
    return {
      kind,
      retryAfter: retryAfter && Math.min(retryAfter, MAX_RETRY_WAIT_S),
    };
  }
  if (kind === "unavailable" || kind === "timeout" || kind === "network") {
    return { kind: "connection" };
  }
  return { kind: "generic" };
}

interface HarassmentMapExplorerProps {
  initialCells: HarassmentCell[];
  categories: HarassmentCategory[];
  periods: HarassmentPeriod[];
  bands: ReportBand[];
  cityNames: Record<string, string>;
  t: Messages["harassmentMap"];
  mapLabels: Messages["mapView"];
  quickExit: { label: string; hint: string };
}

export function HarassmentMapExplorer({
  initialCells,
  categories,
  periods,
  bands,
  cityNames,
  t,
  mapLabels,
  quickExit,
}: HarassmentMapExplorerProps) {
  const router = useRouter();
  const locale = useLocale();
  const [filters, setFilters] = useState<HarassmentFilters>(ALL_FILTERS);
  // Every published cell for the filters: drives the list, the count and (filtered by the view) the map.
  const [cells, setCells] = useState(initialCells);
  // The national list only covers boxes around known cities, so a zoomed-in view is also requested
  // on its own (debounced, snapped); its extra cells are merged into the map.
  const [viewCells, setViewCells] = useState<HarassmentCell[]>([]);
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const [status, setStatus] = useState<Status>("ready");
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  const [retryBlocked, setRetryBlocked] = useState(false);
  const [viewNotice, setViewNotice] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<View>("map");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  // Only the latest request of each kind counts: starting a new one aborts the previous one.
  const listRequest = useRef<AbortController | null>(null);
  const viewRequest = useRef<AbortController | null>(null);
  const viewTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Path of the view request in flight or last answered, so an unchanged snapped view is skipped.
  const lastViewPath = useRef<string | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const fsT = t.live.fullscreen;

  useEffect(
    () => () => {
      listRequest.current?.abort();
      viewRequest.current?.abort();
      clearTimeout(viewTimer.current);
      clearTimeout(retryTimer.current);
    },
    [],
  );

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
        ".maplibregl-popup-close-button",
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
    listRequest.current?.abort();
    const controller = new AbortController();
    listRequest.current = controller;
    clearTimeout(retryTimer.current);
    setRetryBlocked(false);
    setStatus("loading");
    try {
      const result = await getCells(null, next, {
        simulateLatency: true,
        locale,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setCells(result);
      setSelectedId((current) =>
        result.some((cell) => cell.cellId === current) ? current : null,
      );
      setLoadError(null);
      setStatus("ready");
    } catch (error) {
      if (controller.signal.aborted) return;
      const info = describeLoadError(error);
      setLoadError(info);
      setStatus("error");
      if (info.retryAfter) {
        setRetryBlocked(true);
        retryTimer.current = setTimeout(
          () => setRetryBlocked(false),
          info.retryAfter * 1000,
        );
      }
    }
  }

  async function loadView(
    snapped: MapBounds,
    next: HarassmentFilters,
    path: string,
  ) {
    viewRequest.current?.abort();
    const controller = new AbortController();
    viewRequest.current = controller;
    lastViewPath.current = path;
    try {
      const result = await getCells(snapped, next, {
        locale,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setViewCells(result);
      setViewNotice(false);
    } catch {
      if (controller.signal.aborted) return;
      // Keep the last cells; a small notice replaces the full error state.
      lastViewPath.current = null;
      setViewNotice(true);
    }
  }

  function scheduleView(next: MapBounds, nextFilters: HarassmentFilters) {
    clearTimeout(viewTimer.current);
    const snapped = snapBounds(next);
    if (!needsViewRequest(snapped)) return;
    const path = cellsPath(snapped, nextFilters);
    if (path === lastViewPath.current) return;
    viewTimer.current = setTimeout(
      () => void loadView(snapped, nextFilters, path),
      VIEW_DEBOUNCE_MS,
    );
  }

  function applyFilters(next: HarassmentFilters) {
    setFilters(next);
    // Cells of the previous filters must not linger on the map.
    viewRequest.current?.abort();
    clearTimeout(viewTimer.current);
    lastViewPath.current = null;
    setViewCells([]);
    void load(next);
    if (mapBounds) scheduleView(mapBounds, next);
  }

  function handleBoundsChange(next: MapBounds) {
    setMapBounds(next);
    scheduleView(next, filters);
  }

  function handlePlacingChange(next: boolean) {
    setPlacing(next);
    if (next) setFiltersOpen(false);
  }

  // Only the snapped cell is handed over, in memory — never through the URL or storage.
  function startReport(position: SnappedPosition, label?: string) {
    setReportDraft({ position, label });
    exitFullscreen();
    router.push("/map/report");
  }

  const visibleCells = useMemo(() => {
    if (!mapBounds) return cells;
    const merged = new Map(
      cellsInBounds(cells, mapBounds).map((cell) => [cell.cellId, cell]),
    );
    for (const cell of cellsInBounds(viewCells, mapBounds)) {
      if (!merged.has(cell.cellId)) merged.set(cell.cellId, cell);
    }
    return [...merged.values()];
  }, [cells, viewCells, mapBounds]);

  const describe = (cell: HarassmentCell) =>
    `${cell.label ?? t.detail.unnamed}: ${t.legend.bands[cell.band]}`;
  const selected =
    cells.find((cell) => cell.cellId === selectedId) ??
    visibleCells.find((cell) => cell.cellId === selectedId) ??
    null;
  const toggleSelect = (cellId: string) =>
    setSelectedId((current) => (current === cellId ? null : cellId));
  const reportHere = (cell: HarassmentCell) =>
    startReport(
      { cellId: cell.cellId, lat: cell.centerLat, lng: cell.centerLng },
      cell.label,
    );
  const detail = (
    <AreaDetail
      cell={selected}
      cityName={selected ? cityNames[selected.cityId] : undefined}
      categories={categories}
      periods={periods}
      onClose={() => setSelectedId(null)}
      onReportHere={reportHere}
      t={t}
    />
  );

  let body;
  if (status === "error") {
    const copy =
      loadError?.kind === "rateLimited"
        ? { title: t.states.rateLimitedTitle, body: t.states.rateLimitedBody }
        : loadError?.kind === "connection"
          ? { title: t.states.connectionTitle, body: t.states.connectionBody }
          : { title: t.states.errorTitle, body: t.states.errorBody };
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
          {copy.title}
        </p>
        <p className="text-sm">{copy.body}</p>
        {loadError?.retryAfter ? (
          <p className="text-sm">
            {t.states.rateLimitedWait.replace(
              "{seconds}",
              String(loadError.retryAfter),
            )}
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => void load(filters)}
          disabled={retryBlocked}
          className="min-h-11 text-sm font-bold text-navy underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t.states.retry}
        </button>
      </Card>
    );
  } else {
    // No published areas never hides the map: it stays usable (to pan, zoom or place a report).
    const isEmpty = cells.length === 0 && status === "ready";
    const filtered =
      filters.category !== ALL_FILTERS.category ||
      filters.period !== ALL_FILTERS.period;
    // The map has its own "no areas here" message; this one only adds the reset for active filters.
    const showEmptyNotice = isEmpty && filtered;
    const resetButton = (
      <button
        type="button"
        onClick={() => applyFilters(ALL_FILTERS)}
        className="min-h-11 text-sm font-bold text-navy underline underline-offset-4"
      >
        {t.states.reset}
      </button>
    );
    const notices =
      view === "map" && (viewNotice || showEmptyNotice) ? (
        <div
          className={cn(
            "flex flex-col gap-2",
            isFullscreen
              ? "absolute inset-x-3 top-3 z-10 lg:inset-x-auto lg:start-4 lg:max-w-md"
              : "mb-3",
          )}
        >
          {viewNotice ? (
            <div
              role="status"
              className={cn(
                "flex items-center gap-3 rounded-card bg-peach px-4 py-2 text-sm text-navy",
                isFullscreen && "shadow-soft",
              )}
            >
              <p className="flex-1">{t.states.viewNotice}</p>
              <button
                type="button"
                onClick={() => setViewNotice(false)}
                aria-label={t.states.dismissNotice}
                title={t.states.dismissNotice}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-white/60"
              >
                <X aria-hidden="true" size={16} />
              </button>
            </div>
          ) : null}
          {showEmptyNotice ? (
            <div
              role="status"
              className={cn(
                "flex flex-wrap items-center gap-x-4 gap-y-1 rounded-card bg-surface px-4 py-2 text-sm text-navy",
                isFullscreen && "bg-white shadow-soft",
              )}
            >
              <p className="flex-1">
                <span className="font-bold">{t.states.emptyTitle}.</span>{" "}
                {t.states.emptyBody}
              </p>
              {resetButton}
            </div>
          ) : null}
        </div>
      ) : null;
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
          {notices}
          {view === "map" ? (
            <InteractiveHarassmentMap
              cells={visibleCells}
              selectedId={selectedId}
              onSelect={toggleSelect}
              describe={describe}
              onBoundsChange={handleBoundsChange}
              onPlaceReport={(position) => startReport(position)}
              onPlacingChange={handlePlacingChange}
              t={t}
              labels={mapLabels}
              fullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
            />
          ) : isEmpty ? (
            <EmptyState
              title={t.states.emptyTitle}
              description={t.states.emptyBody}
              action={filtered ? resetButton : undefined}
            />
          ) : (
            <AreaList
              cells={cells}
              cityNames={cityNames}
              selectedId={selectedId}
              onSelect={toggleSelect}
              title={t.listTitle}
              bandSuffix={t.sharedReports}
              unnamed={t.detail.unnamed}
            />
          )}
        </div>
        {isFullscreen ? (
          // Bottom sheet on mobile (kept above the map attribution), side panel under the map controls on desktop.
          // Hidden while a report pin is being placed so it never covers the pin or its confirm controls.
          <div
            hidden={placing}
            className="pointer-events-none absolute inset-x-3 bottom-16 z-10 flex max-h-[45dvh] flex-col gap-3 overflow-y-auto overscroll-contain *:pointer-events-auto lg:inset-x-auto lg:end-4 lg:top-[13.5rem] lg:bottom-auto lg:max-h-[calc(100%-14.5rem)] lg:w-80"
          >
            {selected ? detail : null}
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
            {detail}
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
      : `${pad2(cells.length)} ${t.resultsSuffix}`;

  // The same element becomes the overlay, so the MapLibre instance is restyled, never remounted.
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
