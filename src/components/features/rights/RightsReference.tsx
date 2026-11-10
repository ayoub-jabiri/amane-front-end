import { BookOpen } from "lucide-react";
import { FadeIn } from "@/components/motion/FadeIn";
import { Button } from "@/components/ui/Button";
import type { Messages } from "@/lib/i18n";

interface RightsReferenceProps {
  t: Messages["rights"];
  common: Messages["common"];
  links: readonly { label: string; url: string }[];
}

export function RightsReference({ t, common, links }: RightsReferenceProps) {
  const [primary, ...others] = links;

  return (
    <FadeIn className="flex flex-col gap-6 rounded-card bg-surface p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
      <div className="flex gap-4">
        <BookOpen aria-hidden="true" size={24} strokeWidth={2} className="mt-1 shrink-0 text-navy" />
        <div>
          <h2 className="font-bold text-navy sm:text-lg">{t.referenceTitle}</h2>
          <p className="mt-2 text-sm leading-7">{t.referenceBody}</p>
          {others.length ? (
            <p className="mt-2 text-xs" dir="ltr">
              {others.map((link) => link.label).join(" · ")}
            </p>
          ) : null}
        </div>
      </div>
      {primary ? (
        <Button href={primary.url} external variant="outline" className="self-start md:self-auto" aria-label={`${common.officialText} ${common.opensNewTab}`}>
          {common.officialText}
        </Button>
      ) : null}
    </FadeIn>
  );
}
