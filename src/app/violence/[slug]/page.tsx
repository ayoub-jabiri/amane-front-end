import type { Metadata } from "next";
import { Clock } from "lucide-react";
import { notFound } from "next/navigation";
import { GuideContent } from "@/components/features/violence/GuideContent";
import { GuideSidebar } from "@/components/features/violence/GuideSidebar";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getViolenceTypeBySlug, getViolenceTypes } from "@/lib/api/violence";
import { getMessages } from "@/lib/i18n";
import { pad2 } from "@/lib/utils";

export async function generateStaticParams() {
  const types = await getViolenceTypes();
  return types.map((type) => ({ slug: type.slug }));
}

export async function generateMetadata({ params }: PageProps<"/violence/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const guide = await getViolenceTypeBySlug(slug);
  if (!guide) return { title: getMessages().guide.notFound };
  return { title: guide.title, description: guide.summary };
}

export default async function GuidePage({ params }: PageProps<"/violence/[slug]">) {
  const { slug } = await params;
  const guide = await getViolenceTypeBySlug(slug);
  if (!guide) notFound();

  const t = getMessages();

  return (
    <>
      <PageHeader
        titleLines={guide.headline.lines}
        highlight={guide.headline.highlight}
        lead={guide.lead}
        eyebrow={t.guide.badge}
        before={
          <Breadcrumbs
            label={t.common.breadcrumb}
            items={[
              { label: t.common.home, href: "/" },
              { label: t.violence.eyebrow, href: "/violence" },
              { label: guide.title },
            ]}
          />
        }
      >
        <p className="mt-5 inline-flex items-center gap-2 text-sm">
          <Clock aria-hidden="true" size={16} strokeWidth={2} />
          {pad2(guide.readingMinutes)} {t.guide.readingTime}
        </p>
      </PageHeader>

      <Section className="pt-0 sm:pt-0">
        <div className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-14">
          <article>
            <GuideContent guide={guide} t={t.guide} />
          </article>
          <GuideSidebar
            reminder={guide.reminder}
            source={guide.source}
            lastReviewedAt={guide.lastReviewedAt}
            t={t.guide}
            common={t.common}
            mapCallout={t.mapCallout}
          />
        </div>
      </Section>
    </>
  );
}
