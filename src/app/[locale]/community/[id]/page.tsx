import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CommunityThreadView } from "@/components/features/community/CommunityThread";
import { CommunityIntro } from "@/components/features/community/CommunityIntro";
import { Section } from "@/components/ui/Section";
import { getMessages } from "@/lib/i18n-server";

// Stories are created at any time, so only a placeholder is prerendered (it validates the route at build time); every
// other id renders on demand around the same static shell.
export async function generateStaticParams() {
  return [{ id: "0" }];
}

// The story itself is loaded in the browser, so the tab title stays neutral (like the rest of the site).
export async function generateMetadata(): Promise<Metadata> {
  const t = await getMessages();
  return { title: t.community.metaTitle, robots: { index: false } };
}

async function Thread({ params }: { params: PageProps<"/[locale]/community/[id]">["params"] }) {
  const { id } = await params;
  if (!/^\d{1,10}$/.test(id)) notFound();
  const t = await getMessages();

  return (
    <>
      <Section className="pb-4 sm:pb-6">
        <CommunityIntro t={t.community} common={t.common} />
      </Section>
      <Section className="pt-0 sm:pt-0">
        <CommunityThreadView id={id} t={t.community} closeLabel={t.common.menuClose} />
      </Section>
    </>
  );
}

export default function CommunityThreadPage(props: PageProps<"/[locale]/community/[id]">) {
  return (
    <Suspense fallback={null}>
      <Thread params={props.params} />
    </Suspense>
  );
}
