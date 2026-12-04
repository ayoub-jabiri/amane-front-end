import type { Metadata } from "next";
import { Suspense } from "react";
import { CommunityFeed } from "@/components/features/community/CommunityFeed";
import { CommunityIntro } from "@/components/features/community/CommunityIntro";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getMessages, getPageMetadata } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getMessages();
  return getPageMetadata("/community", { title: t.community.metaTitle, description: t.community.metaDescription });
}

export default async function CommunityPage() {
  const t = await getMessages();

  return (
    <>
      <PageHeader eyebrow={t.community.eyebrow} titleLines={t.community.titleLines} highlight={t.community.titleHighlight} lead={t.community.lead} />
      <Section className="pt-0 sm:pt-0" aria-label={t.community.anonymous.title}>
        <CommunityIntro t={t.community} common={t.common} />
      </Section>
      <Section className="pt-0 sm:pt-0">
        {/* The feed reads ?share=1 (useSearchParams), which needs a Suspense boundary. */}
        <Suspense fallback={null}>
          <CommunityFeed t={t.community} closeLabel={t.common.menuClose} />
        </Suspense>
      </Section>
    </>
  );
}
