import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapCallout } from "@/components/features/harassment-map/MapCallout";
import { RightDetail } from "@/components/features/rights/RightDetail";
import { RightsDisclaimer } from "@/components/features/rights/RightsDisclaimer";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { TextLink } from "@/components/ui/TextLink";
import { getRightTopicBySlug, getRightTopics } from "@/lib/api/rights";
import { getMessages } from "@/lib/i18n";

export async function generateStaticParams() {
  const topics = await getRightTopics();
  return topics.map((topic) => ({ slug: topic.slug }));
}

export async function generateMetadata({ params }: PageProps<"/rights/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const topic = await getRightTopicBySlug(slug);
  if (!topic) return { title: getMessages().rights.notFound };
  return { title: topic.title, description: topic.summary };
}

export default async function RightTopicPage({ params }: PageProps<"/rights/[slug]">) {
  const { slug } = await params;
  const topic = await getRightTopicBySlug(slug);
  if (!topic) notFound();

  const t = getMessages();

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
          <RightDetail topic={topic} t={t.rights} common={t.common} />
        </div>
        {topic.slug === "harassment" ? <MapCallout t={t.mapCallout} className="mt-10" /> : null}
        <TextLink href="/rights" className="mt-10">
          {t.rights.allRights}
        </TextLink>
      </Section>
    </>
  );
}
