import type { Metadata } from "next";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getMessages, getPageMetadata } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata("/privacy", "privacy");
}

export default async function PrivacyPage() {
  const t = await getMessages();

  return (
    <>
      <PageHeader
        eyebrow={t.privacy.eyebrow}
        titleLines={t.privacy.titleLines}
        highlight={t.privacy.titleHighlight}
        lead={t.privacy.lead}
      />
      <Section className="pt-0 sm:pt-0">
        <Stagger as="ul" className="grid gap-4 md:grid-cols-3">
          {t.privacy.points.map((point) => (
            <StaggerItem as="li" key={point.title}>
              <Card className="h-full">
                <h2 className="heading-card">{point.title}</h2>
                <p className="mt-3 text-[0.9375rem] leading-8">{point.body}</p>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>
    </>
  );
}
