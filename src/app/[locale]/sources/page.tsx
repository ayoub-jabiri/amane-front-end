import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { ExternalTextLink } from "@/components/ui/ExternalTextLink";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getInternationalFramework, getRightTopics } from "@/lib/api/rights";
import { getServices } from "@/lib/api/services";
import { getViolenceTypes } from "@/lib/api/violence";
import { getLocale, getMessages, getPageMetadata } from "@/lib/i18n-server";
import type { LegalSource } from "@/types";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata("/sources", "sources");
}

export default async function SourcesPage() {
  const locale = await getLocale();
  const [t, violence, rights, international, services] = await Promise.all([
    getMessages(locale),
    getViolenceTypes(locale),
    getRightTopics(locale),
    getInternationalFramework(locale),
    getServices(locale),
  ]);

  const all: LegalSource[] = [...violence, ...rights, ...international, ...services].map((item) => item.source);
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
