import { BadgeCheck } from "lucide-react";
import { FadeIn } from "@/components/motion/FadeIn";
import { ExternalTextLink } from "@/components/ui/ExternalTextLink";
import type { Messages } from "@/lib/i18n";
import type { SupportService } from "@/types";

interface VerificationInfoProps {
  services: SupportService[];
  t: Messages["services"];
  common: Messages["common"];
}

export function VerificationInfo({ services, t, common }: VerificationInfoProps) {
  const sources = Array.from(
    new Map(
      services.filter((s) => s.source.url).map((s) => [s.source.url, s.source] as const),
    ).values(),
  );

  return (
    <FadeIn className="rounded-card bg-surface p-6 sm:p-8">
      <h2 className="flex items-center gap-2 font-bold text-navy sm:text-lg">
        <BadgeCheck aria-hidden="true" size={20} strokeWidth={2} />
        {t.verificationTitle}
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-7">{t.verificationBody}</p>
      {sources.length ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="text-sm font-bold text-navy">{t.verificationSources}</span>
          {sources.map((source) => (
            <ExternalTextLink key={source.url} href={source.url ?? ""} newTabHint={common.opensNewTab}>
              {source.reference}
            </ExternalTextLink>
          ))}
        </div>
      ) : null}
    </FadeIn>
  );
}
