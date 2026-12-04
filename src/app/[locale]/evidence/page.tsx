import type { Metadata } from "next";
import { EvidenceIntro } from "@/components/features/evidence/EvidenceIntro";
import { EvidenceUploader } from "@/components/features/evidence/EvidenceUploader";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getMessages, getPageMetadata } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getMessages();
  return { ...(await getPageMetadata("/evidence", { title: t.evidence.metaTitle, description: t.evidence.metaDescription })), robots: { index: false } };
}

export default async function EvidencePage() {
  const t = await getMessages();

  return (
    <>
      <PageHeader eyebrow={t.evidence.eyebrow} titleLines={t.evidence.titleLines} highlight={t.evidence.titleHighlight} lead={t.evidence.lead} />
      <Section className="pt-0 sm:pt-0" aria-label={t.evidence.safety.title}>
        <EvidenceIntro t={t.evidence} emergency={t.community.emergency} common={t.common} />
      </Section>
      <Section className="pt-0 sm:pt-0">
        <EvidenceUploader t={t.evidence} />
      </Section>
    </>
  );
}
