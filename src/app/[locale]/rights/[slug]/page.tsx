import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapCallout } from "@/components/features/harassment-map/MapCallout";
import { RightDetail } from "@/components/features/rights/RightDetail";
import { RightsDisclaimer } from "@/components/features/rights/RightsDisclaimer";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { TextLink } from "@/components/ui/TextLink";
import { getRightSlugs, getRightTopicBySlug } from "@/lib/api/rights";
import { getLocale, getMessages, getPageMetadata } from "@/lib/i18n-server";

export async function generateStaticParams() {
  return (await getRightSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/rights/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const topic = await getRightTopicBySlug(slug, await getLocale());
  if (!topic) return { title: (await getMessages()).rights.notFound };
  return getPageMetadata(`/rights/${slug}`, { title: topic.title, description: topic.summary });
}

export default async function RightTopicPage({ params }: PageProps<"/[locale]/rights/[slug]">) {
  const { slug } = await params;
  const locale = await getLocale();
  const topic = await getRightTopicBySlug(slug, locale);
  if (!topic) notFound();

  const t = await getMessages(locale);

  return (
    <>
      <PageHeader
        eyebrow={topic.category}
        titleLines={[topic.title]}
        lead={topic.summary}
        before={
          <Breadcrumbs
            label={t.common.breadcrumb}
            items={[
              { label: t.common.home, href: "/" },
              { label: t.rights.eyebrow, href: "/rights" },
              { label: topic.title },
            ]}
          />
        }
      />
      <Section className="pt-0 sm:pt-0">
        <RightsDisclaimer title={t.rights.disclaimerTitle} body={t.rights.disclaimerBody} />
        <div className="mt-10">
          <RightDetail topic={topic} locale={locale} t={t.rights} common={t.common} />
        </div>
        {topic.slug === "harassment" ? <MapCallout t={t.mapCallout} className="mt-10" /> : null}
        <TextLink href="/rights" className="mt-10">
          {t.rights.allRights}
        </TextLink>
      </Section>
    </>
  );
}
