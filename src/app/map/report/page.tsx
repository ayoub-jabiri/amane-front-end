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
import { getMessages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "مشاركة مجهولة",
  description:
    "شاركي تجربة تحرش بشكل مجهول: مكان تقريبي (حوالي 150 متراً) ونوع التحرش ووقته فقط، دون اسم أو هاتف أو موقع دقيق.",
  robots: { index: false },
};

export default async function AnonymousReportPage() {
  const t = getMessages();
  const r = t.mapReport;
  const [cities, categories, periods, links] = await Promise.all([
    getHarassmentCities(),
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
        <ReportWizard
          cities={cities}
          categories={categories}
          periods={periods}
          guidanceLinks={links}
          t={r}
        />
      </Section>
    </>
  );
}
