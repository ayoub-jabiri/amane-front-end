import { Heart } from "lucide-react";
import { MapCallout } from "@/components/features/harassment-map/MapCallout";
import { Badge } from "@/components/ui/Badge";
import { ExternalTextLink } from "@/components/ui/ExternalTextLink";
import type { Messages } from "@/lib/i18n";
import { formatDate } from "@/lib/utils";
import type { LegalSource, Locale } from "@/types";

interface GuideSidebarProps {
  reminder: string;
  source: LegalSource;
  lastReviewedAt?: string;
  locale: Locale;
  t: Messages["guide"];
  common: Messages["common"];
  mapCallout: Messages["mapCallout"];
}

const tocKeys = ["definition", "signs", "example", "next"] as const;

export function GuideSidebar({ reminder, source, lastReviewedAt, locale, t, common, mapCallout }: GuideSidebarProps) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-28">
      <div className="rounded-card bg-peach p-6">
        <p className="flex items-center gap-2 font-bold text-navy">
          <Heart aria-hidden="true" size={18} strokeWidth={2} />
          {t.reminderTitle}
        </p>
        <p className="mt-2 text-[0.9375rem] leading-7 text-navy">{reminder}</p>
      </div>

      <nav aria-labelledby="toc-title" className="rounded-card border border-border p-6">
        <p id="toc-title" className="font-bold text-navy">
          {t.tocTitle}
        </p>
        <ol className="mt-3 space-y-1">
          {tocKeys.map((key) => (
            <li key={key}>
              <a
                href={`#${key}`}
                className="flex min-h-10 items-center rounded-lg px-2 text-sm hover:bg-surface hover:text-navy"
              >
                {t.toc[key]}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="rounded-card bg-surface p-6">
        <p className="text-sm font-bold text-navy">{common.source}</p>
        <p className="mt-2 text-sm leading-7">{source.label}</p>
        <p className="text-xs">{source.reference}</p>
        {source.url ? (
          <ExternalTextLink href={source.url} newTabHint={common.opensNewTab} className="mt-2">
            {common.readOfficialText}
          </ExternalTextLink>
        ) : null}
        <Badge tone="white" className="mt-4">
          {common.lastReviewed}: {lastReviewedAt ? formatDate(lastReviewedAt, locale) : common.pendingReview}
        </Badge>
        {lastReviewedAt ? null : <p className="mt-2 text-xs">{t.reviewNote}</p>}
      </div>

      <MapCallout t={mapCallout} variant="compact" />
    </aside>
  );
}
