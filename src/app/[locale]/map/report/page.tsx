import type { Metadata } from "next";
import { ReportWizard } from "@/components/features/harassment-map/ReportWizard";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import {
  getHarassmentCategories,
  getHarassmentCities,
  getHarassmentGuidanceLinks,
  getHarassmentPeriods,
} from "@/lib/api/harassment";
import { getLocale, getMessages, getPageMetadata } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return { ...(await getPageMetadata("/map/report", "mapReport")), robots: { index: false } };
}

export default async function AnonymousReportPage() {
  const locale = await getLocale();
  const [t, cities, categories, periods, links] = await Promise.all([
    getMessages(locale),
    getHarassmentCities(locale),
    getHarassmentCategories(locale),
    getHarassmentPeriods(locale),
    getHarassmentGuidanceLinks(locale),
  ]);
  const r = t.mapReport;

  return (
    <>
      <PageHeader
        eyebrow={r.eyebrow}
        titleLines={r.titleLines}
        highlight={r.titleHighlight}
        lead={r.lead}
        before={
          <Breadcrumbs
            label={t.common.breadcrumb}
            items={[
              { label: t.common.home, href: "/" },
              { label: t.harassmentMap.eyebrow, href: "/map" },
              { label: r.eyebrow },
            ]}
          />
        }
      />
      <Section className="pt-0 sm:pt-0">
        <ReportWizard
          cities={cities}
          categories={categories}
          periods={periods}
          guidanceLinks={links}
          t={r}
          mapLabels={t.mapView}
          evidence={t.evidence.reportStep}
        />
      </Section>
    </>
  );
}
