import type { Metadata } from "next";
import { Send } from "lucide-react";
import { GuidanceLinks } from "@/components/features/harassment-map/GuidanceLinks";
import { HarassmentMapExplorer } from "@/components/features/harassment-map/HarassmentMapExplorer";
import { MapPrivacyNotice } from "@/components/features/harassment-map/MapPrivacyNotice";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import {
  getHarassmentCategories,
  getHarassmentCities,
  getHarassmentGuidanceLinks,
  getHarassmentPeriods,
  getReportBands,
} from "@/lib/api/harassment";
import { getLocale, getMessages, getPageMetadata } from "@/lib/i18n-server";
import { getOverviewCells } from "@/lib/server/cells";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata("/map", "map");
}

export default async function HarassmentMapPage() {
  const locale = await getLocale();
  const [t, cells, categories, periods, bands, cities, links] = await Promise.all([
    getMessages(locale),
    getOverviewCells(locale),
    getHarassmentCategories(locale),
    getHarassmentPeriods(locale),
    getReportBands(),
    getHarassmentCities(locale),
    getHarassmentGuidanceLinks(locale),
  ]);
  const m = t.harassmentMap;
  const cityNames = Object.fromEntries(
    cities.map((city) => [city.id, city.name]),
  );

  return (
    <>
      <PageHeader
        eyebrow={m.eyebrow}
        titleLines={m.titleLines}
        highlight={m.titleHighlight}
        lead={m.lead}
      />
      <Section className="pt-0 sm:pt-0">
        <MapPrivacyNotice t={m} />
      </Section>
      <Section className="pt-0 sm:pt-0" aria-label={m.filters.label}>
        <HarassmentMapExplorer
          initialCells={cells}
          categories={categories}
          periods={periods}
          bands={bands}
          cityNames={cityNames}
          t={m}
          mapLabels={t.mapView}
          quickExit={{
            label: t.common.quickExit,
            hint: t.common.quickExitHint,
          }}
        />
      </Section>
      <Section className="pt-0 sm:pt-0" aria-labelledby="map-report-cta">
        <div className="flex flex-col gap-6 rounded-card bg-navy p-6 text-white sm:p-10 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h2 id="map-report-cta" className="text-xl font-bold sm:text-2xl">
              {m.reportCta.title}
            </h2>
            <p className="mt-2 text-sm leading-7 text-white/80">
              {m.reportCta.body}
            </p>
          </div>
          <Button
            href="/map/report"
            size="lg"
            leftIcon={<Send aria-hidden="true" size={18} strokeWidth={2} />}
          >
            {m.reportCta.button}
          </Button>
        </div>
      </Section>
      <Section className="pt-0 sm:pt-0">
        <GuidanceLinks links={links} title={m.nextTitle} />
      </Section>
    </>
  );
}
