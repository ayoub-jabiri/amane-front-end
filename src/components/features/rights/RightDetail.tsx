import { Check } from "lucide-react";
import { FadeIn } from "@/components/motion/FadeIn";
import { Badge } from "@/components/ui/Badge";
import { ExternalTextLink } from "@/components/ui/ExternalTextLink";
import type { Messages } from "@/lib/i18n";
import { formatDate } from "@/lib/utils";
import type { Locale, RightTopic } from "@/types";

interface RightDetailProps {
  topic: RightTopic;
  locale: Locale;
  t: Messages["rights"];
  common: Messages["common"];
}

export function RightDetail({ topic, locale, t, common }: RightDetailProps) {
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-14">
      <FadeIn className="space-y-5">
        {topic.body.map((paragraph) => (
          <p key={paragraph} className="text-[0.9375rem] leading-8 sm:text-base sm:leading-9">
            {paragraph}
          </p>
        ))}
        {topic.steps?.length ? (
          <section aria-labelledby="steps-title" className="rounded-card bg-surface p-6 sm:p-8">
            <h2 id="steps-title" className="heading-card">
              {t.stepsTitle}
            </h2>
            <ul className="mt-5 space-y-3">
              {topic.steps.map((step) => (
                <li key={step} className="flex items-start gap-3 text-[0.9375rem] leading-7">
                  <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-primary text-navy-deep">
                    <Check aria-hidden="true" size={13} strokeWidth={3} />
                  </span>
                  {step}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </FadeIn>

      <aside className="h-fit rounded-card bg-peach p-6 lg:sticky lg:top-28">
        <p className="text-sm font-bold text-navy">{common.source}</p>
        <p className="mt-2 text-sm leading-7 text-navy">{topic.source.label}</p>
        <p className="text-xs">{topic.source.reference}</p>
        {topic.source.url ? (
          <ExternalTextLink href={topic.source.url} newTabHint={common.opensNewTab} className="mt-2">
            {common.readOfficialText}
          </ExternalTextLink>
        ) : null}
        <Badge tone="white" className="mt-4">
          {common.lastReviewed}: {topic.lastReviewedAt ? formatDate(topic.lastReviewedAt, locale) : common.pendingReview}
        </Badge>
      </aside>
    </div>
  );
}
