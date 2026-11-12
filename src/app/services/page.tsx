import type { Metadata } from "next";
import { MapCallout } from "@/components/features/harassment-map/MapCallout";
import { ServicesExplorer } from "@/components/features/services/ServicesExplorer";
import { VerificationInfo } from "@/components/features/services/VerificationInfo";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { serviceTypeLabels } from "@/data/services";
import { getCities, getRegions, getServices } from "@/lib/api/services";
import { getMessages } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "الخدمات",
  description: "دليل لجهات الاستماع والمواكبة في المغرب.",
};

export default async function ServicesPage() {
  const t = getMessages();
  const [services, regions, cities] = await Promise.all([getServices(), getRegions(), getCities()]);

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
