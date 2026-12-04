import { HeartHandshake } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import type { Messages } from "@/lib/i18n";

/** Home page entry to the anonymous community space: read stories, or share one without an account. */
export function CommunityHomeCta({ t }: { t: Messages["community"]["homeCta"] }) {
  return (
    <Section aria-labelledby="home-community-title">
      <Card tone="peach" className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8 sm:p-10">
        <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-full bg-primary text-navy-deep sm:size-20">
          <HeartHandshake size={34} strokeWidth={1.75} />
        </span>
        <div className="flex-1">
          <Badge tone="white">{t.badge}</Badge>
          <h2 id="home-community-title" className="heading-section mt-3">
            {t.title}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 sm:text-base">{t.lead}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button href="/community">{t.read}</Button>
          <Button href="/community?share=1" variant="outline">
            {t.share}
          </Button>
        </div>
      </Card>
    </Section>
  );
}
