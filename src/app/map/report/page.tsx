import type { Metadata } from "next";
import { ReportWizard } from "@/components/features/harassment-map/ReportWizard";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import {
  getHarassmentCategories,
  getHarassmentGuidanceLinks,
  getHarassmentPeriods,
  getHarassmentRegions,
} from "@/lib/api/harassment";
import { getMessages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "مشاركة مجهولة",
  description: "شاركي تجربة تحرش بشكل مجهول: الجهة ونوع التحرش فقط، دون اسم أو هاتف أو موقع.",
  robots: { index: false },
};

export default async function AnonymousReportPage() {
  const t = getMessages();
  const r = t.mapReport;
  const [regions, categories, periods, links] = await Promise.all([
    getHarassmentRegions(),
    getHarassmentCategories(),
    getHarassmentPeriods(),
    getHarassmentGuidanceLinks(),
  ]);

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
        <ReportWizard regions={regions} categories={categories} periods={periods} guidanceLinks={links} t={r} />
      </Section>
    </>
  );
}
