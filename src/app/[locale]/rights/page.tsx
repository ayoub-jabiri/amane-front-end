import type { Metadata } from "next";
import { RightsDisclaimer } from "@/components/features/rights/RightsDisclaimer";
import { RightsGrid } from "@/components/features/rights/RightsGrid";
import { RightsReference } from "@/components/features/rights/RightsReference";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getLegalReferenceLinks, getRightTopics } from "@/lib/api/rights";
import { getLocale, getMessages, getPageMetadata } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata("/rights", "rights");
}

export default async function RightsPage() {
  const locale = await getLocale();
  const [t, topics, legalReferenceLinks] = await Promise.all([
    getMessages(locale),
    getRightTopics(locale),
    getLegalReferenceLinks(),
  ]);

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
