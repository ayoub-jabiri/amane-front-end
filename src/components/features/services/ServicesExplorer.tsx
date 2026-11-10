"use client";

import { LayoutGrid, Map as MapIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { ServiceCard } from "@/components/features/services/ServiceCard";
import { ServicesMap } from "@/components/features/services/ServicesMap";
import { easeOutSoft } from "@/components/motion/variants";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Select";
import type { Messages } from "@/lib/i18n";
import { cn, pad2 } from "@/lib/utils";
import type { MapCity, Region, ServiceType, SupportService } from "@/types";

const ALL = "all";
type View = "cards" | "map";

interface ServicesExplorerProps {
  services: SupportService[];
  regions: Region[];
  cities: MapCity[];
  typeLabels: Partial<Record<ServiceType, string>>;
  t: Messages["services"];
  common: Messages["common"];
}

export function ServicesExplorer({ services, regions, cities, typeLabels, t, common }: ServicesExplorerProps) {
  const [region, setRegion] = useState(ALL);
  const [city, setCity] = useState(ALL);
  const [type, setType] = useState(ALL);
  const [view, setView] = useState<View>("cards");

  const cityRegion = new Map(services.filter((s) => s.city).map((s) => [s.city, s.region]));
  const cityOptions = cities.filter((c) => region === ALL || cityRegion.get(c.id) === region);
  const cityName = new Map(cities.map((c) => [c.id, c.name]));

  const visible = services.filter((s) => {
    if (type !== ALL && s.type !== type) return false;
    if (s.scope === "national") return true;
    return (region === ALL || s.region === region) && (city === ALL || s.city === city);
  });
  const activeCityIds = Array.from(new Set(visible.map((s) => s.city).filter(Boolean)));

  function locationOf(service: SupportService) {
    if (service.locationLabel) return service.locationLabel;
    return service.scope === "national" ? t.national : (cityName.get(service.city) ?? t.national);
  }

  function reset() {
    setRegion(ALL);
    setCity(ALL);
    setType(ALL);
  }

  const map = (
    <ServicesMap cities={cities} activeCityIds={activeCityIds} title={t.mapTitle} note={t.mapNote} />
  );

  return (
    <div>
      <div role="group" aria-label={t.filters.label} className="grid gap-3 md:grid-cols-3">
        <Select
          label={t.filters.region}
          value={region}
          onChange={(e) => {
            setRegion(e.target.value);
            setCity(ALL);
          }}
          options={[{ value: ALL, label: t.filters.allRegions }, ...regions.map((r) => ({ value: r.id, label: r.name }))]}
        />
        <Select
          label={t.filters.city}
          value={city}
          onChange={(e) => setCity(e.target.value)}
          options={[{ value: ALL, label: t.filters.all }, ...cityOptions.map((c) => ({ value: c.id, label: c.name }))]}
        />
        <Select
          label={t.filters.type}
          value={type}
          onChange={(e) => setType(e.target.value)}
          options={[
            { value: ALL, label: t.filters.all },
            ...Object.entries(typeLabels).map(([value, label]) => ({ value, label: label ?? value })),
          ]}
        />
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <p className="font-bold text-navy" aria-live="polite">
          {pad2(visible.length)} {t.resultsSuffix}
        </p>
        <div role="group" aria-label={t.viewLabel} className="flex gap-1 rounded-full bg-surface p-1">
          {(
            [
              ["cards", t.viewCards, LayoutGrid],
              ["map", t.viewMap, MapIcon],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              onClick={() => setView(value)}
              className={cn(
                "inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition-colors",
                view === value ? "bg-navy text-white" : "text-navy hover:bg-white",
              )}
            >
              <Icon aria-hidden="true" size={16} strokeWidth={2} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {view === "map" ? (
        <div className="mt-6">{map}</div>
      ) : visible.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title={t.emptyTitle}
            description={t.emptyBody}
            action={
              <button type="button" onClick={reset} className="min-h-11 text-sm font-bold text-navy underline underline-offset-4">
                {t.reset}
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_20rem] lg:items-start">
          <ul className="grid gap-4 md:grid-cols-2">
            <AnimatePresence initial={false} mode="popLayout">
              {visible.map((service) => (
                <motion.li
                  key={service.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3, ease: easeOutSoft }}
                >
                  <ServiceCard service={service} location={locationOf(service)} t={t} common={common} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <div className="lg:sticky lg:top-28">{map}</div>
        </div>
      )}
    </div>
  );
}
