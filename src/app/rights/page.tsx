import type { Metadata } from "next";
import { RightsDisclaimer } from "@/components/features/rights/RightsDisclaimer";
import { RightsGrid } from "@/components/features/rights/RightsGrid";
import { RightsReference } from "@/components/features/rights/RightsReference";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { legalReferenceLinks } from "@/data/rights";
import { getRightTopics } from "@/lib/api/rights";
import { getMessages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "حقوقي",
  description: "شروحات مبسّطة للقانون 103.13 مع الرجوع إلى النص الرسمي.",
};

export default async function RightsPage() {
  const t = getMessages();
  const topics = await getRightTopics();

  return (
    <>
      <PageHeader
        eyebrow={t.rights.eyebrow}
        titleLines={t.rights.titleLines}
        highlight={t.rights.titleHighlight}
        lead={t.rights.lead}
      />
      <Section className="pt-0 sm:pt-0" aria-label={t.rights.allRights}>
        <RightsDisclaimer title={t.rights.disclaimerTitle} body={t.rights.disclaimerBody} />
        <div className="mt-8">
          <RightsGrid topics={topics} common={t.common} />
        </div>
      </Section>
      <Section className="pt-0 sm:pt-0">
        <RightsReference t={t.rights} common={t.common} links={legalReferenceLinks} />
      </Section>
    </>
  );
}
