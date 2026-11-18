import type { Metadata } from "next";
import { MapCallout } from "@/components/features/harassment-map/MapCallout";
import { ViolenceExplorer } from "@/components/features/violence/ViolenceExplorer";
import { ViolenceSafetyCta } from "@/components/features/violence/ViolenceSafetyCta";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getViolenceTypes } from "@/lib/api/violence";
import { getLocale, getMessages, getPageMetadata } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata("/violence", "violence");
}

export default async function ViolencePage() {
  const locale = await getLocale();
  const [t, types] = await Promise.all([getMessages(locale), getViolenceTypes(locale)]);

  return (
    <>
      <PageHeader
        eyebrow={t.violence.eyebrow}
        titleLines={t.violence.titleLines}
        highlight={t.violence.titleHighlight}
        lead={t.violence.lead}
      />
      <Section className="pt-0 sm:pt-0" aria-label={t.violence.searchLabel}>
        <ViolenceExplorer types={types} t={t.violence} linkLabel={t.common.discoverMore} />
      </Section>
      <Section className="pt-4 sm:pt-6">
        <MapCallout t={t.mapCallout} />
      </Section>
      <Section className="pt-0 sm:pt-0">
        <ViolenceSafetyCta t={t.violence.cta} />
      </Section>
    </>
  );
}
