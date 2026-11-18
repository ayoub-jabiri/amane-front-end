import type { Metadata } from "next";
import { MapCallout } from "@/components/features/harassment-map/MapCallout";
import { PathwayClosing, SafetyCallout } from "@/components/features/pathway/PathwayCallouts";
import { PathwaySidebar } from "@/components/features/pathway/PathwaySidebar";
import { PathwayStepper } from "@/components/features/pathway/PathwayStepper";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getPathwaySteps } from "@/lib/api/pathway";
import { getLocale, getMessages, getPageMetadata } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata("/pathway", "pathway");
}

export default async function PathwayPage() {
  const locale = await getLocale();
  const [t, steps] = await Promise.all([getMessages(locale), getPathwaySteps(locale)]);

  return (
    <>
      <PageHeader
        eyebrow={t.pathway.eyebrow}
        titleLines={t.pathway.titleLines}
        highlight={t.pathway.titleHighlight}
        lead={t.pathway.lead}
      />
      <Section className="pt-0 sm:pt-0" aria-label={t.pathway.stepsLabel}>
        <SafetyCallout title={t.pathway.safetyTitle} body={t.pathway.safetyBody} />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem] lg:gap-12">
          <PathwayStepper steps={steps} label={t.pathway.eyebrow} />
          <PathwaySidebar t={t.pathway} />
        </div>
      </Section>
      <Section className="pt-0 sm:pt-0">
        <MapCallout t={t.mapCallout} />
      </Section>
      <Section className="pt-0 sm:pt-0">
        <PathwayClosing title={t.pathway.closingTitle} body={t.pathway.closingBody} />
      </Section>
    </>
  );
}
