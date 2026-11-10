import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { ExternalTextLink } from "@/components/ui/ExternalTextLink";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getRightTopics } from "@/lib/api/rights";
import { getServices } from "@/lib/api/services";
import { getViolenceTypes } from "@/lib/api/violence";
import { getMessages } from "@/lib/i18n";
import type { LegalSource } from "@/types";

export const metadata: Metadata = {
  title: "المصادر",
  description: "المصادر الرسمية والمؤسسية المعتمدة في أمان.",
};

export default async function SourcesPage() {
  const t = getMessages();
  const [violence, rights, services] = await Promise.all([getViolenceTypes(), getRightTopics(), getServices()]);

  const all: LegalSource[] = [...violence, ...rights, ...services].map((item) => item.source);
  const unique = Array.from(new Map(all.map((s) => [s.url ?? s.label, s])).values());

  return (
    <>
      <PageHeader
        eyebrow={t.sources.eyebrow}
        titleLines={t.sources.titleLines}
        highlight={t.sources.titleHighlight}
        lead={t.sources.lead}
      />
      <Section className="pt-0 sm:pt-0">
        <ul className="grid gap-4 md:grid-cols-2">
          {unique.map((source) => (
            <li key={source.url ?? source.label}>
              <Card className="h-full">
                <h2 className="font-bold text-navy">{source.label}</h2>
                {source.url ? (
                  <ExternalTextLink href={source.url} newTabHint={t.common.opensNewTab} className="mt-2">
                    {new URL(source.url).hostname}
                  </ExternalTextLink>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm">{t.common.notAdvice}</p>
      </Section>
    </>
  );
}
