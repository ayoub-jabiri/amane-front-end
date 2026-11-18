import type { Metadata } from "next";
import { MapCallout } from "@/components/features/harassment-map/MapCallout";
import { ServicesExplorer } from "@/components/features/services/ServicesExplorer";
import { VerificationInfo } from "@/components/features/services/VerificationInfo";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getCities, getRegions, getServices, getServiceTypeLabels } from "@/lib/api/services";
import { getLocale, getMessages, getPageMetadata } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata("/services", "services");
}

export default async function ServicesPage() {
  const locale = await getLocale();
  const [t, services, regions, cities, serviceTypeLabels] = await Promise.all([
    getMessages(locale),
    getServices(locale),
    getRegions(locale),
    getCities(locale),
    getServiceTypeLabels(locale),
  ]);

  return (
    <>
      <PageHeader
        eyebrow={t.services.eyebrow}
        titleLines={t.services.titleLines}
        highlight={t.services.titleHighlight}
        lead={t.services.lead}
      />
      <Section className="pt-0 sm:pt-0" aria-label={t.services.filters.label}>
        <ServicesExplorer
          services={services}
          regions={regions}
          cities={cities}
          typeLabels={serviceTypeLabels}
          t={t.services}
          common={t.common}
        />
      </Section>
      <Section className="pt-0 sm:pt-0">
        <VerificationInfo services={services} t={t.services} common={t.common} />
      </Section>
      <Section className="pt-0 sm:pt-0">
        <MapCallout t={t.mapCallout} />
      </Section>
    </>
  );
}
